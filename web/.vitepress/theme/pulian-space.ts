import * as T from 'three'
import {random} from './galaxy-art'

const tau=Math.PI*2
const limit=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v))
type Update=(t:number)=>void
type Site='book'|'plex'|'link'|'omnia'
const cells:Record<Site,[number,number]>={book:[0,0],link:[1,0],plex:[0,1],omnia:[1,1]}

// A projected texture covers separate front surfaces. All coordinates below are
// in the 768 x 512 art cells. The orbiting bodies and foreground particles live
// in world coordinates and are occluded by the surfaces in front of them.
function diorama(id:Site,atlas:T.Texture,updates:Update[],rnd:()=>number){
  const scene=new T.Group()
  const [col,row]=cells[id]
  const surface=new T.MeshBasicMaterial({map:atlas,transparent:true,alphaTest:.09,side:T.DoubleSide})
  const dome=(x:number,y:number,rx:number,ry:number,u:number,v:number)=>
    Math.sqrt(Math.max(0,1-((u-x)/rx)**2-((v-y)/ry)**2))
  function sculpt(depth:(u:number,v:number)=>number,include?:(u:number,v:number)=>boolean){
    const geo=new T.PlaneGeometry(768,512,192,128)
    const pos=geo.attributes.position,uv=geo.attributes.uv
    for(let i=0;i<pos.count;i++){
      const u=pos.getX(i)+384,v=256-pos.getY(i)
      pos.setZ(i,depth(u,v))
      uv.setXY(i,(col+limit(u,3,765)/768)/2,1-(row+limit(v,3,id==='link'?484:509)/512)/2)
    }
    if(include){
      const idx=geo.index!,visible=[]
      for(let i=0;i<idx.count;i+=3){
        const tri=[idx.getX(i),idx.getX(i+1),idx.getX(i+2)]
        const u=384+tri.reduce((a,j)=>a+pos.getX(j),0)/3,v=256-tri.reduce((a,j)=>a+pos.getY(j),0)/3
        if(include(u,v))visible.push(...tri)
      }
      geo.setIndex(visible)
    }
    geo.computeVertexNormals()
    const part=new T.Mesh(geo,surface)
    scene.add(part)
    return part
  }
  function satellite(radius:number,color:string,dist:number,tilt:number,speed:number,start:number){
    const orbit=new T.Group()
    orbit.rotation.z=tilt
    scene.add(orbit)
    const path=new T.EllipseCurve(0,0,dist,dist,0,tau).getPoints(150)
    const ring=new T.LineLoop(new T.BufferGeometry().setFromPoints(path),new T.LineBasicMaterial({color,transparent:true,opacity:.35}))
    orbit.rotation.x=1.27
    orbit.add(ring)
    const moon=new T.Mesh(new T.SphereGeometry(radius,24,16),new T.MeshStandardMaterial({color,roughness:.7}))
    orbit.add(moon)
    updates.push(t=>moon.position.set(dist*Math.cos(t*speed+start),dist*Math.sin(t*speed+start),0))
    return orbit
  }
  if(id==='book'){
    // The book has a spine, sloping leaves and orbiting globes above the fold.
    sculpt((u,v)=>{
      const page=(v-330)*1.06+16*Math.sin(Math.abs(u-430)*.018)
      const sky=95*dome(410,193,224,104,u,v)+65*dome(265,162,50,50,u,v)+45*dome(533,118,36,36,u,v)
      return T.MathUtils.lerp(sky,page,limit((v-217)/75,0,1))
    })
    const dust=[],colors=[]
    for(let i=0;i<470;i++){
      const r=6+rnd()**.68*172,a=i%3*tau/3+r*.038+rnd()*.8
      dust.push(Math.cos(a)*r,(rnd()-.5)*14,Math.sin(a)*r)
      const c=new T.Color(i%5?'#c4d3ff':'#ffeec5')
      colors.push(c.r,c.g,c.b)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(dust,3))
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    const disk=new T.Points(g,new T.PointsMaterial({size:1.1,sizeAttenuation:false,vertexColors:true,transparent:true,opacity:.52,depthWrite:false,blending:T.AdditiveBlending}))
    disk.position.set(28,59,110)
    disk.rotation.order='ZXY';disk.rotation.x=.41;disk.rotation.z=.21
    scene.add(disk);updates.push(t=>disk.rotation.y=t*.12)
  }else if(id==='link'){
    sculpt((u,v)=>T.MathUtils.lerp(
      (Math.min(115,v*.5)+12*Math.sin(u*.019))*limit(v/140,0,1),
      178*dome(349,262,224,210,u,v),T.MathUtils.smoothstep(v,128,225)))
    const sat=satellite(8,'#ffd99a',288,.21,.21,1.2)
    sat.position.set(-36,-32,0)
    const panels=new T.Mesh(new T.BoxGeometry(52,12,3),new T.MeshStandardMaterial({color:'#69a6ce',metalness:.4}))
    sat.children[1].add(panels)
  }else if(id==='plex'){
    sculpt((u,v)=>{
      const x=u-409,y=v-237,across=.525*x+.851*y
      const radius=Math.hypot(.851*x-.525*y,across*1.84)
      const band=T.MathUtils.smoothstep(radius,133,217)*T.MathUtils.smoothstep(Math.hypot(x,y),92,138)
      return T.MathUtils.lerp(100*dome(409,237,102,102,u,v),across*1.25+22*Math.sin((radius-190)/42),band)
    })
    const orbit=new T.Group();orbit.rotation.z=.55;scene.add(orbit)
    orbit.position.set(24,19,0)
    const race=new T.Group();race.rotation.x=1.02;orbit.add(race)
    const lights=new T.Group();race.add(lights)
    const glow=new T.MeshBasicMaterial({color:'#fff1bd'})
    for(let i=0;i<18;i++){
      const a=i*tau/18
      const block=new T.Mesh(new T.BoxGeometry(3,13,4),glow)
      block.position.set(315*Math.cos(a),315*Math.sin(a),0)
      block.rotation.z=a;lights.add(block)
    }
    race.add(new T.Mesh(new T.TorusGeometry(315,.95,6,128),new T.MeshBasicMaterial({color:'#cfaa6e',transparent:true,opacity:.58})))
    updates.push(t=>lights.rotation.z=t*.105)
  }else{
    const whale=(u:number,v:number)=>u>514&&v>(u<561?143:106)&&v<238&&v<174+(u-514)*.71
    sculpt((u,v)=>T.MathUtils.lerp(80*dome(332,126,226,132,u,v),100*dome(344,295,306,205,u,v),
      T.MathUtils.smoothstep(v,184,249)),(u,v)=>!whale(u,v))
    const visitor=sculpt((u,v)=>58+34*dome(620,179,103,42,u,v),whale)
    updates.push(t=>{visitor.position.set(Math.sin(.47*t)*16,Math.sin(.86*t)*10,24*Math.sin(t*.4))})
    const spray=new T.BufferGeometry(),drops=new Float32Array(110*3)
    const speed=Array.from({length:110},(_,i)=>{
      drops[3*i]=(i%2?180:408)+rnd()*24-384;drops[3*i+2]=117+rnd()*6
      return .65+rnd()*.35
    })
    spray.setAttribute('position',new T.BufferAttribute(drops,3))
    const water=new T.Points(spray,new T.PointsMaterial({color:'#dcfaff',size:1.3,sizeAttenuation:false,transparent:true,opacity:.69,depthWrite:false}))
    scene.add(water)
    updates.push(t=>{
      speed.forEach((rate,i)=>drops[i*3+1]=-52-((t*rate+i*.618)%1)**1.25*(i%2?123:159))
      spray.attributes.position.needsUpdate=true
    })
  }
  return scene
}

export function createSpace(canvas:HTMLCanvasElement,links:HTMLElement[],ready:()=>void,onFail:()=>void){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'})
  const root=canvas.parentElement!
  const space=new T.Scene(),cam=new T.PerspectiveCamera(43,1,.1,160)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const rnd=random(2001),updates:Update[]=[]
  const stars:number[]=[]
  for(let i=0;i<4800;i++)stars.push((rnd()-.5)*65,(rnd()-.5)*48,3-rnd()*48)
  const cloud=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(stars,3)),new T.PointsMaterial({size:.021,color:'#d7e9ff',transparent:true,opacity:.64}))
  space.add(cloud,new T.HemisphereLight(0xe9f5ff,0x454262,1.5))
  const sun=new T.DirectionalLight(0xffedcf,2.1)
  sun.position.set(-4,5,3);space.add(sun)
  let disposed=false,loaded=false
  const texture=new T.TextureLoader().load('/space/pulian-voyage.webp',()=>{loaded=true},undefined,onFail)
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
  const worlds=links.map(el=>{
    const id=el.dataset.site as Site
    const group=diorama(id,texture,updates,rnd)
    space.add(group)
    return {el,group,id,anchor:new T.Vector3(),origin:new T.Vector3(),scale:1,emphasis:0}
  })
  const depth=[.45,-.82,.95,-.2],distance=12
  let w=1,h=1,frustum=1,angle=0,tilt=0,zoom=1,tx=0,ty=0,tz=1
  function resize(){
    w=root.clientWidth;h=root.clientHeight
    renderer.setPixelRatio(Math.min(1.65,devicePixelRatio))
    renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()
    frustum=2*Math.tan(cam.fov*Math.PI/360)
    worlds.forEach(({el,origin},i)=>{
      const width=el.offsetWidth
      const height=width*2/3
      const unit=frustum*(distance-depth[i])/h
      origin.set((el.offsetLeft-w/2)*unit,(h/2-el.offsetTop)*unit,depth[i])
      worlds[i].scale=height*unit/512
    })
  }
  const observer=new ResizeObserver(resize)
  observer.observe(root);resize()
  const projected=new T.Vector3()
  let frame=0,started=0,last=0,shown=false,paused=false,active=true
  let target:Site|undefined,begin=0
  function draw(now:number){
    if(disposed||paused)return
    frame=requestAnimationFrame(draw)
    if(!loaded || (shown && now-last<(target?12:29)))return
    if(!started)started=now
    const dt=Math.min(50,now-last);last=now
    const t=reduced.matches?0:(now-started)*.001
    const blend=reduced.matches?1:1-Math.exp(-dt*.012)
    angle+=(tx-angle)*blend;tilt+=(ty-tilt)*blend;zoom+=(tz-zoom)*blend
    const focus=worlds.find(it=>it.id===target)
    const k=focus?limit((now-begin)/1050,0,1):0
    const fly=k*k*(3-2*k)
    const baseZ=distance/zoom
    cam.position.set(Math.sin(angle)*baseZ,tilt*baseZ,Math.cos(angle)*baseZ)
    cam.lookAt(0,0,0)
    if(focus){
      cam.position.lerp(new T.Vector3(focus.origin.x,focus.origin.y,focus.origin.z+2.8),fly)
      cam.quaternion.slerp(new T.Quaternion(),fly)
    }
    cam.updateMatrixWorld()
    for(const step of updates)step(t)
    worlds.forEach((obj,i)=>{
      const {el,group,origin}=obj
      const hover=el.matches(':hover,:focus-visible')||target===obj.id
      obj.emphasis+=((hover?1:0)-obj.emphasis)*blend
      group.position.copy(origin)
      group.position.y+=reduced.matches?0:.034*Math.sin(t*.68+i*1.7)
      // A little camera-facing correction keeps the near and far shoulders readable.
      group.rotation.set(tilt*.45,angle*.52+Math.sin(t*.24+i)*.022,0)
      group.scale.setScalar(obj.scale*(1+obj.emphasis*.065))
      group.scale.z*=.24+fly*.54
      projected.copy(group.position).project(cam)
      const sx=(projected.x+1)*w/2-el.offsetLeft,sy=(1-projected.y)*h/2-el.offsetTop
      el.style.setProperty('--dx',sx.toFixed(2)+'px');el.style.setProperty('--dy',sy.toFixed(2)+'px')
      el.style.setProperty('--scale',String(limit(zoom,.88,1.17)))
    })
    cloud.rotation.z=t*.0009
    renderer.render(space,cam)
    if(!shown){shown=true;ready()}
  }
  function visibility(){
    paused=document.hidden||!active
    cancelAnimationFrame(frame)
    if(!paused)frame=requestAnimationFrame(draw)
  }
  const lost=(e:Event)=>{e.preventDefault();onFail()}
  canvas.addEventListener('webglcontextlost',lost)
  document.addEventListener('visibilitychange',visibility)
  frame=requestAnimationFrame(draw)
  return {
    setActive(value:boolean){active=value;visibility()},
    move(x:number,y:number){tx=limit(tx+x*.004,-.34,.34);ty=limit(ty+y*.002,-.15,.15)},
    zoom(d:number){tz=limit(tz-d*.0008,.88,1.17)},
    reset(){tx=ty=0;tz=1},
    fly(id?:Site){target=id;begin=performance.now()},
    dispose(){
      disposed=true;cancelAnimationFrame(frame);observer.disconnect()
      document.removeEventListener('visibilitychange',visibility)
      canvas.removeEventListener('webglcontextlost',lost)
      space.traverse(x=>{if(x instanceof T.Mesh||x instanceof T.Line||x instanceof T.Points){
        x.geometry.dispose();x.material.dispose()
      }})
      texture.dispose();renderer.dispose()
      for(const el of links){for(const key of ['--dx','--dy','--scale'])el.style.removeProperty(key)}
    }
  }
}
