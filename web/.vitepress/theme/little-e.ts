import {Mesh,SphereGeometry,MeshStandardMaterial,SkinnedMesh,MathUtils,type Object3D} from 'three'
export type Mood='idle'|'watch'|'cover'|'error'|'success'|'born'|'wave'|'point'|'fly'|'catch'

// The handbook model has one bone per arm. Give the original arm vertices a
// second bend at the elbow for the two-handed poses. Keep the textured gloves,
// face, cape and rest pose from the GLB. No material or model substitution.
export function glovePose(root:Object3D){
  let skin:SkinnedMesh|undefined
  root.traverse(m=>{if(m instanceof SkinnedMesh&&!m.name.startsWith('Expression'))skin=m})
  if(!skin)return
  const geo=skin.geometry,pos=geo.attributes.position,base=pos.clone()
  const {smoothstep,lerp}=MathUtils
  const joints:{i:number;d:number;x:number;y:number;z:number;along:number;across:number;w:number}[]=[]
  for(let i=0;i<base.count;i++){
    const x=Math.abs(base.getX(i)),y=base.getY(i),z=base.getZ(i)
    const w=smoothstep(x,.367,.50)*smoothstep(z,-.005,.045)*smoothstep(y,.55,.64)*(1-smoothstep(y,1,1.12))
    if(!w)continue
    const along=(x-.687)*.617-(y-.716)*.787,across=(x-.687)*.787+(y-.716)*.617
    joints.push({i,d:Math.sign(base.getX(i)),x,y,z,along,across,w})
  }
  const elbows=[-1,1].map(side=>{
    const joint=new Mesh(new SphereGeometry(.121,24,18),new MeshStandardMaterial({color:0xbab4aa,roughness:.54}))
    joint.visible=false
    root.add(joint)
    return {joint,side}
  })
  let lift=0,clasp=0,previous=-1
  return (mode:string,dt:number)=>{
    const cover=mode==='cover',hold=mode==='catch'||mode==='born'
    if(!cover&&!hold&&!lift&&!clasp)return
    const gain=1-Math.exp(-dt*12)
    lift=lerp(lift,Number(cover),gain);clasp=lerp(clasp,Number(hold),gain)
    if(lift<.001)lift=0
    if(clasp<.001)clasp=0
    if(lift>.999)lift=1
    if(clasp>.999)clasp=1
    if(previous===lift+2*clasp&&(lift===1||clasp===1))return lift
    previous=lift+2*clasp
    const blend=lift+clasp,high=blend?lift/blend:0
    for(const {joint,side} of elbows){
      joint.visible=blend>.54
      joint.scale.setScalar(smoothstep(blend,.54,.99))
      joint.position.set(side*(.449+.32*Math.sin(blend*Math.PI)),1.035,.59+.29*Math.sin(blend*Math.PI))
    }
    for(const {i,d,x,y,z,along:u,across:v,w} of joints){
      // A bent sleeve runs from shoulder via elbow to wrist. Its last
      // section keeps the glove rigid and turns its fingertips upward.
      const weight=w*blend
      const forearm=Math.max(0,Math.min(1,(u+.315)/.225))
      const wrist=smoothstep(u,-.147,-.068)
      const radius=v-.217*u
      const hx=lerp(.152,.189,high)-u*.62+v*1.41
      const hy=lerp(.97,1.61,high)+u*1.53+v*.65
      const hz=lerp(.64,.82,high)-(z-.17)*1.25
      const tx=lerp(.46-.195*forearm+radius,hx,wrist)+.32*Math.sin(blend*Math.PI)
      const ty=lerp(1.02+forearm*lerp(-.13,.45,high)+radius*.46,hy,wrist)
      const tz=lerp(.14+smoothstep(u,-.43,-.29)*.49+forearm*.18-(z-.13),hz,wrist)+.29*Math.sin(blend*Math.PI)
      pos.setXYZ(i,d*lerp(x,tx,weight),lerp(y,ty,weight),lerp(z,tz,weight))
    }
    pos.needsUpdate=true
    geo.computeVertexNormals()
    return lift
  }
}
