import * as T from 'three'
import {astronaut,shuttle,paperDial,wheel} from './ring-model'
import {piecesOf,pose,type Display} from './hinges'
import sheetURL from '../fieldbook/plates.png'
export function instrument(canvas:HTMLCanvasElement,data:Display){
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:true})
 if(!gl)throw Error('此设备未提供 WebGL 2')
 const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true})
 renderer.setPixelRatio(Math.min(1.75,window.devicePixelRatio))
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFShadowMap
 const scene=new T.Scene(), camera=new T.PerspectiveCamera(32,1,.1,110)
 const light=new T.DirectionalLight(0xffebcd,2.05)
 light.position.set(-5,12,6);light.castShadow=true
 Object.assign(light.shadow.camera,{left:-12,right:12,bottom:-12,top:12,near:.1,far:44})
 light.shadow.mapSize.set(1024,1024);light.shadow.bias=-.0005;light.shadow.normalBias=.016
 const rim=new T.DirectionalLight(0xc4dbff,1.14);rim.position.set(3,5,-6)
 scene.add(new T.HemisphereLight(0xfffcf2,0xe4cba0,1.23),light,rim)
 const brass=0xc18b43,ivory=0xffedc7,blue=0x183669,ink=0x0e1e41,gold=0xffd17e
 const point=(x:number,y:number,z:number)=>new T.Vector3(x,y,z)
 const group=(host:T.Object3D,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);host.add(g);return g}
 const mat=(color:number)=>new T.MeshStandardMaterial({color,roughness:color===brass?.32:.66,metalness:color===brass?.64:.06})
 function mesh(g:T.Object3D,geo:T.BufferGeometry,m:T.Material|number,x=0,y=0,z=0){
   const o=new T.Mesh(geo,typeof m==='number'?mat(m):m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;g.add(o);return o
 }
 const box=(g:T.Object3D,w:number,h:number,d:number,c:number,x=0,y=0,z=0)=>mesh(g,new T.BoxGeometry(w,h,d),c,x,y,z)
 const coin=(g:T.Object3D,r:number,h:number,c:number,x=0,y=0,z=0)=>mesh(g,new T.CylinderGeometry(r,r,h,48),c,x,y,z)
 const axle=(g:T.Object3D,a:T.Vector3,b:T.Vector3,r=.045,c=brass)=>{
   const o=coin(g,r,a.distanceTo(b),c);o.position.lerpVectors(a,b,.5);o.quaternion.setFromUnitVectors(point(0,1,0),b.clone().sub(a).normalize());return o
 }
 const deck=group(scene),dial=wheel();dial.position.y=.54;deck.add(dial)
 const print=mesh(deck,new T.CircleGeometry(5.1,112),new T.MeshStandardMaterial({map:paperDial()}),0,.799);print.rotation.x=-Math.PI/2
 const book=group(scene,0,-.57,0),wings=[-1,1].map(side=>{
   const panel=group(book)
   for(const [height,color,width] of [[-.2,blue,7.9],[-.14,brass,7.88],[-.09,ivory,7.77],[-.05,brass,7.71],[0,ivory,7.7]])box(panel,width,.067,10.9,color,side*width/2,height)
   for(const x of [1,-1])box(panel,7.25,.01,.018,brass,side*3.85,.038,5.13*x)
   box(panel,.018,.01,10.26,brass,side*7.47,.038)
   for(const z of [-4.92,4.92]){const stud=coin(panel,.103,.04,brass,side*7.23,.05,z);stud.scale.x=.62;stud.rotation.y=.45}
   return {side,panel}
 })
 axle(book,point(0,0,-5.4),point(0,0,5.4),.096)
 const groups=piecesOf(data)
 const signs:T.Sprite[]=[]
 function badge(g:T.Object3D,txt:string,lit:boolean,y:number){
   const tex=document.createElement('canvas');tex.width=256;tex.height=128
   const ctx=tex.getContext('2d')!
   ctx.fillStyle=lit?'#a76216':'#132c59';ctx.beginPath();ctx.roundRect(5,7,246,114,17);ctx.fill()
   ctx.lineWidth=7;ctx.strokeStyle='#f9d794';ctx.stroke()
   ctx.fillStyle='ivory';ctx.font='bold '+(txt.length>3?61:82)+'px Georgia,serif';ctx.textAlign='center';ctx.fillText(txt,128,89,214)
   const texture=new T.CanvasTexture(tex);texture.colorSpace=T.SRGBColorSpace
   const label=new T.Sprite(new T.SpriteMaterial({map:texture,transparent:true,depthTest:false,depthWrite:false}))
   label.position.set(0,y,.28);label.renderOrder=5;label.scale.set(1.18,.59,1)
   signs.push(label);g.add(label)
 }
 const pivots=groups.pieces.map(p=>{
   const g=group(deck,p.x,.82,p.z)
   const color=p.lit?brass:blue
   const figure=group(g)
   if(p.kind==='beacon'||p.kind==='cell'){
     box(g,p.size!*.998,.13,p.size!*.998,brass,0,.06)
     box(g,p.size!*.96,.07,p.size!*.96,p.lit?blue:0xefe0ba,0,.139)
     if(p.kind==='beacon'){
       coin(figure,.38,.19,brass,0,.19);coin(figure,.12,.81,brass,0,.59)
       mesh(figure,new T.OctahedronGeometry(.36),gold,0,1.17)
       badge(g,p.label,true,1.95)
     }
   }else{
     coin(g,p.kind==='case'?1:.78,.11,brass,0,.06);coin(g,p.kind==='case'?.91:.72,.105,color,0,.15)
     if(p.kind==='pilot'){const obj=astronaut();obj.position.y=.22;obj.scale.setScalar(.86);figure.add(obj)}
     if(p.kind==='ship'){const ship=shuttle();ship.position.y=1.13;ship.rotation.x=.6;ship.rotation.z=-.28;figure.add(ship)}
     if(p.kind==='cabin'){
       coin(figure,.55,.94,ivory,0,.68)
       for(let i=0;i<12;i++){const a=i*Math.PI/6;box(figure,.16,.55,.045,ink,Math.sin(a)*.555,.72,Math.cos(a)*.555).rotation.y=a}
       coin(figure,.62,.14,brass,0,1.2)
       mesh(figure,new T.SphereGeometry(.53,24,16,0,2*Math.PI,0,Math.PI/2),blue,0,1.26)
       coin(figure,.065,.38,gold,0,1.82)
     }
     if(p.kind==='case'){
       box(figure,1.46,1.29,1.4,color,0,.86)
       for(const x of [-.54,.54])box(figure,.1,1.36,1.46,gold,x,.86)
       for(const y of [.32,1.4])box(figure,1.5,.053,1.43,brass,0,y)
     }
     badge(g,p.label,p.lit,p.kind==='case'?2.12:p.kind==='dock'?.72:2.74)
   }
   return {p,g,figure}
 })
 for(const [i,j] of groups.edges)axle(deck,pivots[i].g.position.clone().setY(.97),pivots[j].g.position.clone().setY(.97),.096,brass)
 const art=[0,0,0,0,1,2,3,4,4,5,6,6,5,7,8][data.chapter]
 let alive=true
 const portrait=new T.TextureLoader().load(sheetURL,()=>{if(alive)paint()})
 portrait.colorSpace=T.SRGBColorSpace
 portrait.repeat.set(.328,.327);portrait.offset.set((art%3)/3+.002,(2-Math.floor(art/3))/3+.003)
 const scenery=group(book,0,.06,-5)
 const arch=new T.Shape();arch.moveTo(-5.1,0);arch.lineTo(-5.1,3.45);arch.bezierCurveTo(-4.1,6.05,4.1,6.05,5.1,3.45);arch.lineTo(5.1,0);arch.closePath()
 const plaque=mesh(scenery,new T.ExtrudeGeometry(arch,{depth:.09,bevelThickness:.04,bevelSize:.11,bevelSegments:3}),brass,0,0,-.13)
 const front=new T.ShapeGeometry(arch),verts=front.attributes.position
 for(let i=0;i<verts.count;i++)front.attributes.uv.setXY(i,verts.getX(i)/10.2+.5,verts.getY(i)/5.52)
 mesh(scenery,front,new T.MeshBasicMaterial({map:portrait,side:T.DoubleSide}),0,0,.013)
 plaque.castShadow=false
 const feet=[-1,1].map(side=>{
   const g=group(book,side*5.72,.09,-3.36)
   const a=group(g),b=group(g)
   for(const arm of [a,b]){
     box(arm,.16,2.35,.19,brass,0,1.17)
     box(arm,.18,2.12,.07,blue,0,1.17,.079)
     for(const y of [.02,2.33])coin(arm,.162,.28,gold,0,y).rotation.z=Math.PI/2
   }
   const support=group(g)
   box(support,.4,.27,2.1,brass)
   for(const z of [-.89,.89])box(support,.24,.81,.24,blue,0,.4,z)
   mesh(support,new T.SphereGeometry(.57,24,16,0,Math.PI*2,0,Math.PI/2),blue,0,.83)
   coin(support,.63,.12,brass,0,.84);coin(support,.06,.61,brass,0,1.43)
   return {a,b,support}
 })
 scene.traverse(o=>{if(o instanceof T.Mesh){o.receiveShadow=true;o.castShadow=o!==plaque}})
 let yaw=-.24,pitch=.63,mag=1,f=1
 function paint(){
   const angle=pose(f)
   scenery.visible=pitch<1.42
   wings.forEach(({panel,side})=>panel.rotation.z=side*angle.wing)
   scenery.rotation.x=(1-angle.back.angle/(Math.PI*.432))*Math.PI/2
   scenery.scale.x=Math.max(.01,Math.cos(angle.wing))
   feet.forEach(({a,b,support})=>{
     const {angle:q,run,rise}=angle.back
     a.rotation.x=Math.PI/2-q;b.rotation.x=q-Math.PI/2;a.position.z=-run*2.35;b.position.z=run*2.35
     support.position.y=rise*2.35;support.rotation.x=(1-f)*Math.PI/2
   })
   deck.position.y=-.5+angle.deck.rise*.34
   deck.scale.set(1,.05+.95*angle.deck.rise/.625,1)
   for(const {figure} of pivots)figure.rotation.x=(1-angle.front.rise/.527)*-Math.PI/2
   for(const l of signs)l.visible=f>.68
   // The pin joints settle between the pages as the boards meet.
   book.scale.z=.94;deck.scale.x=Math.max(.01,Math.cos(angle.wing))
   feet.forEach(({a},i)=>{a.parent!.position.x=(i?1:-1)*5.72*Math.cos(angle.wing)})
   const d=23.8*Math.max(1,1.31/camera.aspect)/mag
   camera.position.set(d*Math.sin(yaw)*Math.cos(pitch),d*Math.sin(pitch)+.8,d*Math.cos(yaw)*Math.cos(pitch))
   camera.lookAt(0,1,0)
   renderer.render(scene,camera)
 }
 function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(w*h<1)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);paint()}
 function view(x:number,y:number,k:number,open:number){yaw=x;pitch=Math.min(1.555,Math.max(.08,y));mag=k;f=open;paint()}
 function close(){
   alive=false
   const used=new Set<T.Material|T.BufferGeometry|T.Texture>()
   scene.traverse(o=>{
     if(o instanceof T.Mesh||o instanceof T.Sprite){
       if(o instanceof T.Mesh)used.add(o.geometry)
       for(const m of Array.isArray(o.material)?o.material:[o.material]){used.add(m);if(m.map)used.add(m.map)}
     }
   })
   for(const u of used)u.dispose()
   light.shadow.dispose();renderer.dispose();renderer.forceContextLoss()
 }
 return {resize,view,close}
}
