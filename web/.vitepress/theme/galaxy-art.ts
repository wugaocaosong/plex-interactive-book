import * as T from 'three';
import {galaxyFragment} from './vendor/galaxy-explorer/paint';

export function random(seed=2412){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);}

/** Clustered arm distribution adapted from Galaxy Explorer buildDust (MIT).
 * Scaled to 18 world units, deterministic random source, PLEX cyan/violet palette. */
export function galaxyDust(count:number){
 const rand=random(),tau=Math.PI*2,R=18,coords:number[]=[],colors:number[]=[],sizes:number[]=[];
 const grand=()=>rand()+rand()+rand()-1.5;
 const arm=(r:number)=>{const i=rand()<.7?Math.floor(rand()*2)*2:Math.floor(rand()*2)*2+1;return {major:i%2===0,angle:i*tau/4+r*.85*tau+(rand()-.5)*.5};};
 const clusters=Array.from({length:Math.max(20,Math.round(count/200))},()=>{const r=rand()**.72,a=arm(r),d=r*R+(rand()-.5)*2.3;return {x:Math.cos(a.angle)*d,y:Math.sin(a.angle)*d,r,major:a.major,size:.3+rand()*rand()*1.8};});
 const inner=new T.Color('#ffceac'),outer=new T.Color('#65bcd8'),color=new T.Color();
 for(let i=0;i<count;i++){
  let r:number,major:boolean;
  if(rand()<.8){const c=clusters[Math.floor(rand()*clusters.length)];r=c.r;major=c.major;coords.push(c.x+grand()*c.size,c.y+grand()*c.size,grand()*1.2*((1-r)+.2)*.45);}
  else{r=rand()**.72;const a=arm(r),d=r*R+(rand()-.5)*2.3;major=a.major;coords.push(Math.cos(a.angle)*d,Math.sin(a.angle)*d,(rand()-.5)*1.2*((1-r)+.2));}
  color.copy(inner).lerp(outer,T.MathUtils.clamp((r-.12)*3,0,1));if(rand()<.2)color.set('#a276d6');color.multiplyScalar(major?.28:.12);colors.push(color.r,color.g,color.b);sizes.push(.16+rand()**5*2.2);
 }
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(coords,3));geometry.setAttribute('aColor',new T.Float32BufferAttribute(colors,3));geometry.setAttribute('aScale',new T.Float32BufferAttribute(sizes,1));
 const material=new T.ShaderMaterial({uniforms:{uTime:{value:0}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:`uniform float uTime;attribute vec3 aColor;attribute float aScale;varying vec3 tint;void main(){float r=length(position.xy);float a=uTime*(.035+.055/(1.+r));mat2 spin=mat2(cos(a),-sin(a),sin(a),cos(a));vec3 q=vec3(spin*position.xy,position.z+sin(uTime*.5+r)*.08);vec4 p=modelViewMatrix*vec4(q,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(aScale*45./max(1.,-p.z),.45,5.);tint=aColor*(.82+.18*sin(uTime*.7+aScale*12.));}`,fragmentShader:`varying vec3 tint;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float glow=exp(-d*d*5.);gl_FragColor=vec4(tint,glow);}`});
 return new T.Points(geometry,material);
}

export function paintedGalaxy(renderer:T.WebGLRenderer,mobile:boolean){
 const size=mobile?512:1024,target=new T.WebGLRenderTarget(size,size,{depthBuffer:false});
 const material=new T.ShaderMaterial({uniforms:{uR:{value:360},uArms:{value:4},uTight:{value:.85},uBright:{value:.65},uInter:{value:.14},uLane:{value:.82},uHii:{value:.6}},vertexShader:'varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:galaxyFragment});
 const geometry=new T.PlaneGeometry(900,900),scene=new T.Scene(),camera=new T.OrthographicCamera(-450,450,450,-450,.1,10);camera.position.z=1;scene.add(new T.Mesh(geometry,material));
 renderer.setRenderTarget(target);renderer.render(scene,camera);renderer.setRenderTarget(null);geometry.dispose();material.dispose();
 const plane=new T.Mesh(new T.PlaneGeometry(45,45),new T.MeshBasicMaterial({map:target.texture,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,opacity:.65}));
 return {plane,target};
}

export function canvasTexture(draw:(ctx:CanvasRenderingContext2D)=>void,w=512,h=512){const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;draw(canvas.getContext('2d')!);const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;return texture;}

export function makeBook(){
 const root=new T.Group(),hinge=new T.Group();const textures:T.Texture[]=[];
 const paper=canvasTexture(c=>{c.fillStyle='#f3e7cf';c.fillRect(0,0,512,512);for(let y=0;y<512;y+=3){c.fillStyle=y%9===0?'#b6a78c':'#dacdb5';c.fillRect(0,y,512,1);}});textures.push(paper);
 const edge=new T.MeshStandardMaterial({map:paper,roughness:.9}),black=new T.MeshStandardMaterial({color:'#11151a',roughness:.83});
 const pages=new T.Mesh(new T.BoxGeometry(3.05,4.64,.38),edge);root.add(pages);
 const backMaterial=new T.MeshStandardMaterial({roughness:.8});
 const spineMaterial=new T.MeshStandardMaterial({roughness:.8});
 const back=new T.Mesh(new T.BoxGeometry(3.2,4.8,.07),[black,black,black,black,black,backMaterial]);back.position.z=-.24;root.add(back);
 const spine=new T.Mesh(new T.BoxGeometry(.09,4.8,.55),[black,spineMaterial,black,black,black,black]);spine.position.x=-1.57;root.add(spine);
 // Thin blue endpapers sit between the page block and the overhanging boards.
 const lining=new T.MeshStandardMaterial({color:0x216ae5,roughness:.87});
 const linerGeometry=new T.BoxGeometry(3.10,4.68,.022);
 for(const z of [-.204,.210]){
  const liner=new T.Mesh(linerGeometry,lining);liner.position.z=z;root.add(liner);
 }
 const frontMaterial=new T.MeshStandardMaterial({color:'#ffffff',roughness:.72});
 const front=new T.Mesh(new T.BoxGeometry(3.2,4.8,.075),[black,black,black,black,frontMaterial,black]);front.name='front-cover';front.position.x=1.6;hinge.position.set(-1.6,0,.24);hinge.add(front);root.add(hinge);
 // Keep the printed title page legible while the cover rotates through shadow.
 const titleMaterial=new T.MeshBasicMaterial({toneMapped:false});
 const title=new T.Mesh(new T.PlaneGeometry(3.03,4.62),titleMaterial);title.position.z=.223;root.add(title);
 root.rotation.set(.1,-.36,-.04);
 return {root,hinge,frontMaterial,backMaterial,spineMaterial,titleMaterial,textures};
}
