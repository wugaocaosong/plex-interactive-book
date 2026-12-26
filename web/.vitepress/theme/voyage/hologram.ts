import * as T from 'three'
import {attacks,hashLayout,type HashState,type QueenState} from './discovery'

type Subject=HashState|QueenState
type Label={i:number;pos:T.Vector3;text:string;aria:string}
type Mount = {
  canvas: HTMLCanvasElement
  overlay: HTMLElement
  choose: (index:number)=>void
  fallback: ()=>void
}
const brass=0xf7bc65, ice=0x85edff, navy=0x123050, ivory=0xe0ebff, red=0xff7667
const tau=Math.PI*2

export function createHologram({canvas,overlay,choose,fallback}:Mount){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'})
  renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1))
  renderer.outputColorSpace=T.SRGBColorSpace
  const scene=new T.Scene()
  const camera=new T.OrthographicCamera(-4,4,4,-4,.2,50)
  const key=new T.DirectionalLight(0xe6f3ff,2.6)
  key.position.set(4,9,6)
  const rim=new T.DirectionalLight(0x70bcff,3.4)
  rim.position.set(-5,3,-6)
  scene.add(new T.HemisphereLight(0xe2ecff,0x5685ba,1.65),key,rim)
  const stage=new T.Group()
  scene.add(stage)
  const geometries=new Map<string,T.BufferGeometry>()
  const materials=new Map<string,T.Material>()
  const cylinder=new T.CylinderGeometry(1,1,1,32)
  const cube=new T.BoxGeometry()
  const pearl=new T.OctahedronGeometry(1,0)
  const ball=new T.SphereGeometry(1,16,12)
  for(const g of [cylinder,cube,pearl,ball]) geometries.set(g.uuid,g)
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)')
  const ray=new T.Raycaster()
  const hotspot:T.Mesh[]=[]
  let labelEls:{node:HTMLButtonElement,point:T.Vector3}[]=[]
  let marker:T.Group|undefined
  let rising:T.Group|undefined
  let startAngle=0,endAngle=0
  let pulse:T.Mesh|undefined
  let last:Subject|undefined
  let width=1,height=1,yaw=-.3,tilt=1,desiredYaw=yaw,desiredTilt=tilt
  let started=0,frame=0,priorTime=0,shown=true,destroyed=false
  let drag:{id:number;x:number;y:number;a:number;b:number;turned:boolean}|undefined
  const dynamicGeometries:T.BufferGeometry[]=[]
  function shape(key:string,make:()=>T.BufferGeometry) {
    let m=geometries.get(key)
    if(!m){m=make();geometries.set(key,m)}
    return m
  }
  function paint(color:number,lit=false,alpha=1){
    const k=color+'/'+lit+'/'+alpha
    let mat=materials.get(k)
    if(!mat){
      const props={color,opacity:alpha,transparent:alpha<1,depthWrite:alpha===1}
      mat=lit ? new T.MeshBasicMaterial(props) : new T.MeshStandardMaterial({...props,roughness:.52,metalness:.28})
      materials.set(k,mat)
    }
    return mat
  }
  function group(p:T.Object3D,x=0,y=0,z=0){
    const n=new T.Group()
    n.position.set(x,y,z);p.add(n);return n
  }
  function mesh(p:T.Object3D,geo:T.BufferGeometry,mat:T.Material,x:number,y:number,z:number,w=1,h=1,d=1) {
    const m=new T.Mesh(geo,mat)
    m.scale.set(w,h,d);m.position.set(x,y,z);p.add(m)
    return m
  }
  function disk(p:T.Object3D,r:number,h:number,y:number,color:number,lit=false) {
    return mesh(p,cylinder,paint(color,lit),0,y,0,r,h,r)
  }
  function box(p:T.Object3D,x:number,y:number,z:number,w:number,h:number,d:number,color:number,lit=false) {
    return mesh(p,cube,paint(color,lit),x,y,z,w,h,d)
  }
  function hoop(p:T.Object3D,r:number,width:number,y:number,color:number,lit=false) {
    const geom=shape('ring'+r+'-'+width,()=>new T.TorusGeometry(r,width,6,r>1?88:32))
    const m=mesh(p,geom,paint(color,lit),0,y,0)
    m.rotation.x=-Math.PI/2
    return m
  }
  function rod(p:T.Object3D,a:T.Vector3,b:T.Vector3,r:number,color:number,alpha=1){
    const mid=a.clone().lerp(b,.5)
    const m=mesh(p,cylinder,paint(color,true,alpha),mid.x,mid.y,mid.z,r,a.distanceTo(b),r)
    m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize())
    return m
  }
  function clickable(m:T.Mesh,i:number){m.userData.hit=i;hotspot.push(m)}
  function labels(nodes:Label[]){
    overlay.replaceChildren()
    labelEls=nodes.map(({i,pos,text,aria})=>{
      const node=document.createElement('button')
      node.textContent=text
      node.type='button';node.ariaLabel=aria
      node.dataset.voyageAct='holo-'+i
      node.onclick=()=>choose(i)
      overlay.append(node)
      return {node,point:pos}
    })
  }

  function shuttle(p:T.Group,hit:number){
    const craft=group(p,0,.18,0)
    const body=mesh(craft,shape('hull',()=>new T.ConeGeometry(.21,.75,8)),paint(ivory),0,.05,0,1,1,.9)
    body.rotation.x=-Math.PI/2
    clickable(body,hit)
    mesh(craft,ball,paint(0x3267b2),0,.16,-.02,.11,.09,.19)
    for(const sign of [-1,1]){
      const wing=box(craft,sign*.235,.05,.1,.328,.055,.28,0xb3cee3)
      wing.rotation.y=-sign*.48
      clickable(wing,hit)
      box(craft,sign*.27,.08,.19,.11,.05,.29,brass)
      const engine=mesh(craft,cylinder,paint(navy),sign*.125,.04,.24,.063,.41,.063)
      engine.rotation.x=Math.PI/2
      mesh(craft,ball,paint(ice,true),sign*.125,.04,.45,.052,.052,.09)
    }
    return craft
  }
  const orbit=(a:number,r=2.42,y=0)=>new T.Vector3(r*Math.sin(a),y,-r*Math.cos(a))
  function station(s:HashState){
    const h=hashLayout(s)
    const phi=(i:number)=>tau*i/h.capacity
    hoop(stage,2.44,.155,-.06,navy)
    hoop(stage,2.28,.025,-.09,ice,true)
    hoop(stage,2.65,.048,-.09,brass)
    hoop(stage,3.31,.009,-.13,0x5899cd,true)
    hoop(stage,1.95,.016,-.27,0x72aadd)
    for(let j=0;j<36;j++){
      const a=tau*j/36
      const v=orbit(a,3.3,-.12)
      box(stage,v.x,v.y,v.z,.028,.018,j%3===0?.15:.07,j%3===0?brass:0x5887b5,true).rotation.y=-a
    }
    disk(stage,1.02,.26,-.19,navy)
    hoop(stage,1.02,.025,-.08,ice,true)
    disk(stage,.78,.17,.05,0x35557a)
    hoop(stage,.705,.04,.14,brass)
    const globe=mesh(stage,ball,paint(0x255f99),0,.34,0,.63,.63,.63)
    globe.rotation.y=-.4
    for(const tilt of [0,.52,1.05]){
      const orbitLine=hoop(stage,.71,.016,.35,0x96dfff,true)
      orbitLine.rotation.z=tilt
    }
    const tags:Label[]=[]
    h.slots.forEach((v,i)=>{
      const angle=phi(i)
      const at=orbit(angle)
      const bay=group(stage,at.x,0,at.z)
      bay.rotation.y=-angle
      const active=i===h.last
      const color=active?brass:v==='×'?red:ice
      box(bay,0,-.2,1.2,.22,.13,1.58,0x466992)
      box(bay,0,-.123,1.2,.032,.02,1.42,active?brass:0x4491c4,true)
      clickable(disk(bay,.613,.21,.025,0x214565),i)
      disk(bay,.51,.04,.15,0x0a1931)
      hoop(bay,.55,.032,.18,color,true)
      if(typeof v==='number'){
        const ship=shuttle(bay,i)
        if(last?.kind==='hash' && hashLayout(last).slots[i]!==v) rising=ship
      } else if(v==='×'){
        for(const a of [-.8,.8]) box(bay,0,.2,0,.076,.03,.57,red,true).rotation.y=a
      }
      tags.push({i,pos:orbit(angle,3.17,.26),text:i+' · '+(v??'空'),aria:`探查 ${i} 号泊位，${v??'空'}`})
    })
    labels(tags)
    for(let j=1;j<s.path.length;j++){
      const pts=Array.from({length:18},(_,k)=>orbit(phi(s.path[j-1]+k/17),2.45,.54))
      const curve=new T.TubeGeometry(new T.CatmullRomCurve3(pts),17,.042,5,false)
      dynamicGeometries.push(curve)
      mesh(stage,curve,paint(brass,true),0,0,0)
    }
    if(h.last!=null){
      endAngle=phi(h.last)
      startAngle=s.path.length>1?endAngle-phi(1):endAngle
      marker=group(stage)
      pulse=mesh(marker,pearl,paint(0xffe5a6,true),0,0,0,.12,.24,.12)
      hoop(marker,.165,.022,0,brass,true)
    }
  }


  function beacon(p:T.Object3D,side:number,hot:boolean) {
    const tower=group(p,0,.1,0)
    const color=hot?red:brass
    tower.scale.setScalar(side)
    disk(tower,.315,.07,.05,navy)
    hoop(tower,.263,.022,.095,color,true)
    disk(tower,.16,.13,.135,0xde9742)
    const bottom=new T.Vector3(0,.62,0)
    for(let i=0;i<3;i++){
      const a=tau*i/3
      const foot=orbit(a,.226,.1)
      rod(tower,foot,bottom,.042,color)
    }
    disk(tower,.15,.065,.57,0xe2ba78)
    mesh(tower,pearl,paint(0xffedba,true),0,.77,0,.16,.23,.16)
    mesh(tower,ball,paint(color,true,.13),0,.77,0,.27,.27,.27)
    return tower
  }

  function moon(s:QueenState){
    const n=s.size, side=4.9/n
    const axis=(i:number)=>(i-(n-1)/2)*side
    const row=s.path.length
    const bad=s.lock<0?[]:attacks(s.path,row,s.lock)
    box(stage,0,-.18,0,5.18,.34,5.18,navy)
    box(stage,0,-.16,0,5.21,.035,5.21,0x77c4ea,true)
    for(const dir of [-1,1]){
      box(stage,dir*2.53,.01,0,.06,.04,5.1,brass)
      box(stage,0,.01,dir*2.53,5.1,.04,.06,brass)
      for(const sign of [-1,1]){
        const pillar=group(stage,dir*2.55,.04,sign*2.55)
        disk(pillar,.13,.21,.018,0x3b679a)
        disk(pillar,.092,.04,.14,ice,true)
      }
    }
    const tags:Label[]=[]
    for(let r=0;r<n;r++){
      for(let c=0;c<n;c++){
        const cell=group(stage,axis(c),0,axis(r))
        const isActive=r===row
        const blocked=(s.show && r>=row && attacks(s.path,r,c).length>0) || (isActive&&s.lock===c)
        const tone=blocked?0x823e53:isActive?0x25698b:(r+c)%2?0x2b4669:0x1b334f
        const square=box(cell,0,.036,0,side*.968,.12,side*.968,tone)
        if(isActive){
          clickable(square,c)
          box(cell,0,.112,-side*.433,side*.78,.021,.028,blocked?red:brass,true)
          tags.push({i:c,pos:new T.Vector3(axis(c),.195,axis(r)),text:String(c+1),aria:`第 ${r+1} 行第 ${c+1} 列`})
        }
        if(s.path[r]===c){
          const tower=beacon(cell,side,bad.includes(r))
          if(last?.kind==='queen' && r===row-1 && last.path.length<row) rising=tower
          if(!s.show)continue
          for(const delta of [-1,0,1]){
            const count=Math.min(n-1-r,delta===-1?c:delta===1?n-1-c:n)
            if(count===0)continue
            const a=new T.Vector3(axis(c),.1+.77*side,axis(r))
            const b=new T.Vector3(axis(c+count*delta),.19,axis(r+count))
            rod(stage,a,b,.014,red,.8)
            mesh(stage,ball,paint(red,true),b.x,b.y,b.z,.05,.05,.05)
          }
        }
      }
    }
    labels(tags)
  }

  const position = new T.Vector3()
  function draw(now:number){
    frame=0
    if(!shown||destroyed||document.hidden)return
    const snap=motion.matches
    const mix=snap?1:1-Math.exp(-Math.min(60,now-priorTime)/72)
    yaw+=(desiredYaw-yaw)*mix
    tilt+=(desiredTilt-tilt)*mix
    priorTime=now
    const tween=snap?1:Math.min(1,Math.max(0,(now-started)/490))
    const ease=1-(1-tween)**3
    if(marker)marker.position.copy(orbit(startAngle+(endAngle-startAngle)*ease,2.42,.79+.2*Math.sin(ease*Math.PI)))
    if(pulse)pulse.rotation.y=3*ease
    if(rising)rising.position.y=(last?.kind==='queen' ? .1 : .18)+1.3*(1-ease)
    camera.position.set(13*Math.sin(yaw)*Math.cos(tilt),13*Math.sin(tilt),13*Math.cos(yaw)*Math.cos(tilt))
    camera.lookAt(0,0,0)
    renderer.render(scene,camera)
    for(const {node,point} of labelEls){
      position.copy(point).project(camera)
      node.style.left=(position.x+1)*width/2+'px'
      node.style.top=(1-position.y)*height/2+'px'
    }
    if(tween<1 || Math.abs(desiredTilt-tilt)+Math.abs(desiredYaw-yaw)>.003)request()
  }
  function request(){
    if(!frame && shown && !destroyed && !document.hidden)frame=requestAnimationFrame(draw)
  }
  function resize(){
    width=canvas.clientWidth
    height=canvas.clientHeight
    if(!width || !height)return
    const ratio=width/height
    const k=(last?.kind==='hash'?3.92:3.89)*Math.max(1,1/ratio)
    camera.left=-k*ratio;camera.right=k*ratio
    camera.top=k;camera.bottom=-k
    camera.updateProjectionMatrix()
    renderer.setSize(width,height,false)
    request()
  }
  function refresh(s:Subject){
    if(destroyed)return
    hotspot.length=0
    dynamicGeometries.splice(0).forEach(g=>g.dispose())
    stage.clear()
    pulse=marker=rising=undefined
    if(s.kind==='hash') station(s)
    else moon(s)
    last=s
    started=performance.now()
    resize()
  }
  function down(e:PointerEvent){
    if(e.button || !e.isPrimary)return
    canvas.setPointerCapture(e.pointerId)
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,a:desiredYaw,b:desiredTilt,turned:false}
  }
  function move(e:PointerEvent){
    if(!drag || e.pointerId!==drag.id)return
    const x=e.clientX-drag.x,y=e.clientY-drag.y
    if(Math.abs(x)+Math.abs(y)<5&&!drag.turned)return
    drag.turned=true
    desiredYaw=drag.a-x*.012
    desiredTilt=T.MathUtils.clamp(drag.b+y*.01,.48,1.48)
    request()
  }
  function release(e:PointerEvent){
    if(!drag||e.pointerId!==drag.id)return
    const turned=drag.turned
    drag=undefined
    if(turned||e.type!=='pointerup')return
    const r=canvas.getBoundingClientRect()
    ray.setFromCamera(new T.Vector2(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height),camera)
    const hit=ray.intersectObjects(hotspot,false)[0]
    if(hit)choose(hit.object.userData.hit)
  }
  function rotate(a:number,b:number){
    if(!a&&!b){desiredYaw=-.3;desiredTilt=1}
    else {desiredYaw+=a;desiredTilt=T.MathUtils.clamp(desiredTilt+b,.48,1.48)}
    request()
  }
  function lost(e:Event){e.preventDefault();fallback()}
  const observer=new ResizeObserver(resize)
  observer.observe(canvas)
  const visible=new IntersectionObserver(rows=>{shown=rows[0]?.isIntersecting??true;request()})
  visible.observe(canvas)
  document.addEventListener('visibilitychange',request)
  canvas.addEventListener('webglcontextlost',lost)
  canvas.addEventListener('pointerdown',down)
  canvas.addEventListener('pointermove',move)
  canvas.addEventListener('pointerup',release)
  canvas.addEventListener('pointercancel',release)
  return {
    refresh,rotate,
    dispose(){
      if(destroyed)return
      destroyed=true
      cancelAnimationFrame(frame)
      observer.disconnect();visible.disconnect()
      document.removeEventListener('visibilitychange',request)
      canvas.removeEventListener('webglcontextlost',lost)
      canvas.removeEventListener('pointerdown',down)
      canvas.removeEventListener('pointermove',move)
      canvas.removeEventListener('pointerup',release)
      canvas.removeEventListener('pointercancel',release)
      overlay.replaceChildren()
      dynamicGeometries.forEach(g=>g.dispose())
      geometries.forEach(g=>g.dispose())
      materials.forEach(m=>m.dispose())
      scene.clear()
      renderer.dispose()
      renderer.forceContextLoss()
    }
  }
}
