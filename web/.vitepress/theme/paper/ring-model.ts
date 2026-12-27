import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { crew, maxCrew } from './ring-state'

const tau=Math.PI*2
const navy=0x122d57, deep=0x0a1d3c, white=0xfff5dd, cobalt=0x214579, cream=0xf5d7a2, brass=0xb67527
const sine=.46, cosine=Math.sqrt(1-sine*sine)
const viewW=11.7,viewH=7.76,center=.62,orbit=4.14
// Keep the two rear nameplates clear of the front helmets in projection.
function orbitAngle(angle:number){ return angle-.112*Math.sin(2*angle) }
export function location(id:number,seats=crew){
  const a=orbitAngle(seats.indexOf(id)*tau/seats.length)
  return {x:Math.sin(a)*orbit,z:-Math.cos(a)*orbit}
}
export function position(id:number,seats=crew){
  const {x,z}=location(id,seats)
  return {left:(50+100*x/viewW)+'%',top:(50+100*((center-.28)*cosine+z*sine)/viewH)+'%'}
}

// One batch of vertex-coloured card and enamel per movable part.
function assembly(){
  const parts:T.BufferGeometry[]=[]
  function add(g:T.BufferGeometry,color:number,x:number,y:number,z:number,rz=0,ry=0,rx=0){
    const b=g.index ? g.toNonIndexed() : g
    if(b!==g)g.dispose()
    b.rotateX(rx).rotateZ(rz).rotateY(ry).translate(x,y,z)
    const c=new T.Color(color), rgb=new Float32Array(b.attributes.position.count*3)
    for(let i=0;i<rgb.length;i+=3)c.toArray(rgb,i)
    b.setAttribute('color',new T.BufferAttribute(rgb,3))
    parts.push(b)
  }
  function box(w:number,h:number,d:number,color:number,x:number,y:number,z:number,rz=0,ry=0,rx=0){
    add(new T.BoxGeometry(w,h,d),color,x,y,z,rz,ry,rx)
  }
  function sphere(w:number,h:number,d:number,color:number,x:number,y:number,z:number,rz=0){
    add(new T.SphereGeometry(1,20,14).scale(w,h,d),color,x,y,z,rz)
  }
  function cylinder(top:number,bottom:number,h:number,color:number,y:number,n=80){
    add(new T.CylinderGeometry(top,bottom,h,n),color,0,y,0)
  }
  function finish(){
    const merged=mergeGeometries(parts)
    parts.forEach(part=>part.dispose())
    return new T.Mesh(merged,new T.MeshStandardMaterial({vertexColors:true,roughness:.79}))
  }
  return {add,box,sphere,cylinder,finish}
}

export function astronaut(){
  const {add,sphere,box,cylinder,finish}=assembly()
  const sleeve=assembly()
  // Folded foot support, life pack, printed seams and layered visor.
  box(.88,.062,.87,cream,0,.035,-.06)
  box(.75,.89,.055,cream,0,.42,-.28,0,0,.33)
  box(.9,.76,.38,navy,0,1,-.22)
  box(.95,.58,.35,white,0,1,-.22)
  sphere(.425,.54,.305,white,0,.965,0)
  cylinder(.4,.399,.072,navy,.786,36)
  box(.355,.245,.045,cobalt,0,1.123,.302)
  box(.155,.12,.028,cream,-.05,1.126,.33)
  box(.055,.078,.026,0xe59e37,.103,1.14,.334)
  for(const s of [-1,1]){
    const x=.205*s
    sphere(.177,.355,.182,white,x,.51,0)
    sphere(.194,.163,.258,navy,x,.224,.054)
    box(.38,.056,.472,deep,x,.131,.057)
    add(new T.CylinderGeometry(.17,.173,.05,16),cobalt,x,.434,0)
    const arm=s>0?sleeve.sphere:sphere
    arm(.155,.345,.169,white,.44*s,1.02,.027,.21*s)
    arm(.148,.176,.144,cream,.5*s,.758,.06)
    arm(.15,.075,.157,cobalt,.495*s,.818,.044)
    arm(.13,.162,.153,white,.5*s,.69,.09)
    sphere(.123,.191,.142,navy,.477*s,1.736,0)
    sphere(.089,.152,.133,cream,.535*s,1.736,0)
    sphere(.059,.09,.08,cobalt,.575*s,1.736,0)
  }
  cylinder(.35,.395,.121,navy,1.36,32)
  sphere(.521,.538,.48,white,0,1.783,0)
  sphere(.478,.455,.33,brass,0,1.817,.244)
  sphere(.453,.43,.334,deep,0,1.82,.258)
  sphere(.42,.374,.303,0x163262,0,1.865,.296)
  sphere(.405,.349,.284,0x091939,0,1.836,.313)
  sphere(.126,.045,.021,0xa4c2ea,-.14,2.041,.531,.35)
  sphere(.042,.038,.023,white,-.269,1.951,.526)
  sphere(.053,.019,.022,0x7f9ed2,.262,1.716,.528,.34)
  const body=finish(),arm=sleeve.finish()
  // Hinge the right sleeve at the shoulder, retaining the rest pose of the original miniature.
  arm.geometry.translate(-.406,-1.203,-.03)
  arm.position.set(.406,1.203,.03)
  body.add(arm)
  return body
}

export function paperDial(){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=1536
  const ctx=canvas.getContext('2d')!
  ctx.translate(768,768)
  function circle(r:number,fill:string){
    ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.fillStyle=fill;ctx.fill()
  }
  circle(768,'#a77747');circle(763,'#ffe3af')
  circle(747,'#314675');circle(745,'#f8e6c4')
  circle(482,'#b48648');circle(474,'#f7e4bf');circle(451,'#786448')
  const well=ctx.createRadialGradient(-80,-30,12,0,0,445)
  well.addColorStop(0,'#34578f');well.addColorStop(.9,'#1a356a');well.addColorStop(1,'#0d1e3b')
  ctx.fillStyle=well;ctx.beginPath();ctx.arc(0,0,445,0,tau);ctx.fill()
  for(let i=0;i<120;i++){
    ctx.rotate(tau/120);ctx.fillStyle=i%5?'#766143':'#132d57'
    ctx.fillRect(-1,-750,i%5?1.5:3,i%5?18:38)
    ctx.fillStyle='#ffe9af77';ctx.fillRect(-1,-440,2,i%5?12:68)
    if(i%5===0)ctx.fillRect(-.65,-424,1.3,410)
    ctx.beginPath();ctx.arc(0,-601,3.2,0,tau);ctx.fillStyle='#182e56';ctx.fill()
  }
  for(let r=80;r<434;r+=69){
    ctx.strokeStyle='#eec689aa';ctx.lineWidth=1.6;ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.stroke()
  }
  for(let i=0;i<16;i++){
    ctx.rotate(tau/16)
    for(const side of [-1,1]){
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(39*side,-81);ctx.lineTo(0,i%2?-246:-396);ctx.closePath()
      ctx.fillStyle=side>0?'#fff0c6':'#b58140';ctx.fill()
    }
  }
  // Deterministic tooth on the paper, independent of animation time.
  let seed=132
  for(let i=0;i<49000;i++){
    seed=seed*16807%2147483647;const x=seed/2147483647*1536-768
    seed=seed*16807%2147483647;const y=seed/2147483647*1536-768
    ctx.fillStyle=i%2?'#49270c17':'#ffffff31';ctx.fillRect(x,y,1.7,1.9)
  }
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace
  return texture
}
export function wheel(){
  const {box,cylinder,finish}=assembly()
  cylinder(5.02,5.12,.095,brass,-.52)
  cylinder(5.04,4.92,.108,cream,-.437)
  cylinder(4.83,4.83,.52,deep,-.133)
  cylinder(5.05,5.055,.105,navy,.126)
  cylinder(5.11,5.08,.103,cream,.198)
  for(let n=0;n<32;n++){
    const a=tau*n/32
    for(const s of [-1,1]){
      const t=a+.043*s
      box(.08,.752,.17,n%2?cream:cobalt,4.92*Math.sin(t),-.123,4.92*Math.cos(t),s*.75,t)
    }
    box(.139,.583,.18,cream,4.948*Math.sin(a),-.127,4.948*Math.cos(a),0,a)
  }
  cylinder(.458,.5,.138,brass,.319)
  cylinder(.379,.405,.121,cream,.424)
  cylinder(.235,.314,.122,brass,.519)
  return finish()
}
export function shuttle(){
  const {add,box,cylinder,sphere,finish}=assembly()
  cylinder(.28,.29,1.21,white,0,20)
  cylinder(.285,.27,.15,cobalt,-.57,20)
  add(new T.ConeGeometry(.28,.59,20),navy,0,.885,0)
  sphere(.175,.176,.09,navy,0,.29,.25)
  for(const s of [-1,1])box(.217,.82,.18,cobalt,s*.348,-.282,0,.4*s)
  add(new T.ConeGeometry(.19,.83,12),0xffb837,0,-.97,0,Math.PI)
  return finish()
}
export type DialState = {seats?:number[];step:number;fold:number;alive:number[];focus:number;pick:number;exit:number;progress:number;angle:number;tilt:number;wave?:number}
export function buildRing(canvas:HTMLCanvasElement,context:WebGL2RenderingContext){
  const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true})
  const scene=new T.Scene(), rig=new T.Group()
  const camera=new T.OrthographicCamera(-viewW/2,viewW/2,viewH/2,-viewH/2,.1,80)
  camera.position.set(0,center+20*sine,20*cosine)
  camera.lookAt(0,center,0)
  scene.add(rig)
  const sun=new T.DirectionalLight(0xfff3d4,2.05)
  sun.position.set(-6,10,6)
  scene.add(new T.HemisphereLight(0xfff9ef,0xe5ccae,1.73),sun)
  const face=paperDial()
  const disc=new T.Mesh(new T.CircleGeometry(5.105,120),new T.MeshBasicMaterial({map:face}))
  disc.rotation.x=-Math.PI/2
  disc.position.y=.254
  const base=wheel()
  const arrow=new T.Group()
  const pointer=assembly()
  pointer.box(.125,.095,2.58,0xd79223,0,.4,-1.64)
  pointer.add(new T.ConeGeometry(.278,.84,4),0xffb125,0,.402,-3.12,0,0,-Math.PI/2)
  pointer.box(.252,.091,1.13,brass,0,.394,.87)
  arrow.add(pointer.finish())
  rig.add(base,disc,arrow)
  const proto=astronaut(), ship=shuttle()
  rig.add(ship)
  const ghost=new T.Mesh(new T.CircleGeometry(.63,24),new T.MeshBasicMaterial({color:navy,transparent:true,opacity:.22,depthWrite:false}))
  ghost.rotation.x=-Math.PI/2;ghost.scale.x=1.38
  const actors=Array.from({length:maxCrew},(_,i)=>{
    const id=i+1, person=proto.clone(), shadow=ghost.clone()
    const glow=new T.Mesh(new T.TorusGeometry(.624,.058,6,32),new T.MeshBasicMaterial({color:0xd0891a}))
    glow.rotation.x=Math.PI/2
    rig.add(person,shadow,glow)
    return {id,person,shadow,glow}
  })
  function size(){
    const {clientWidth:w,clientHeight:h}=canvas
    if(!w||!h)return
    const dpr=Math.min(Math.max(devicePixelRatio,1.45),2,1560/w)
    renderer.setSize(Math.round(w*dpr),Math.round(h*dpr),false)
  }
  function render(state:DialState){
    const {seats=crew,alive,focus,pick,exit,progress:p,angle,fold,tilt}=state
    rig.rotation.y=tilt*.035
    rig.scale.y=.025+.975*fold
    arrow.rotation.y=-orbitAngle(angle)
    ship.visible=!!exit&&p<1
    if(ship.visible){
      const source=location(exit,seats)
      const t=Math.max(0,(p-.32)/.68)
      ship.position.set(source.x+.5+4.7*t,1.34+t*3.86,source.z-.61-2.1*t)
      ship.rotation.z=-.52-.45*t
      ship.scale.setScalar(Math.min(1,p*6,4*(1-p)))
    }
    for(const {id,person,shadow,glow} of actors){
      const {x,z}=location(id,seats)
      shadow.position.set(x+.32,.264,z+.07)
      glow.position.set(x,.29,z)
      const departing=exit===id && p<.61
      const raised=alive.includes(id)
      const t=departing?Math.min(1,p/.61):0
      person.visible=raised||departing;shadow.visible=raised
      glow.visible=raised && (focus===id||pick===id)
      glow.material.color.setHex(pick===id?0x287ef1:0xe09a19)
      if(!person.visible)continue
      person.position.set(x+.58*t,.279+t*.99,z-.56*t)
      person.rotation.y=-x*.065
      // Adjacent paper tabs catch one after the other as the wheel rises.
      const opened=T.MathUtils.clamp((fold-.03*(id-1))/.754,0,1)
      person.rotation.x=(-1+opened)*1.36
      person.rotation.z=departing?-t*.54:0
      const tWave=state.wave??0
      person.children[0].rotation.z=raised&&alive.length===1
        ? Math.sin(Math.min(1,tWave*4,(1-tWave)*4)*Math.PI/2)*(1.79+.31*Math.sin(6*Math.PI*tWave)) : 0
      person.scale.setScalar((1-t*.98)*(focus===id ? .91 : .814)*Math.min(1,7/seats.length))
    }
    renderer.render(scene,camera)
  }
  function dispose(){
    const resources=new Set<T.BufferGeometry|T.Material>()
    scene.traverse(o=>{if(o instanceof T.Mesh){resources.add(o.geometry);resources.add(o.material)}})
    for(const r of resources)r.dispose()
    face.dispose();renderer.dispose()
  }
  return {size,render,dispose}
}
