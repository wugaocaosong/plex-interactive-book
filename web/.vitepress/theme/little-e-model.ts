import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

/** The generated asset is served with the book; no remote model API runs in the browser. */
export async function loadLittleE(height=6.2):Promise<T.Group>{
  const {scene}=await new GLTFLoader().loadAsync('/brand/little-e-3d/model.glb');
  const bounds=new T.Box3().setFromObject(scene),size=bounds.getSize(new T.Vector3());
  if(!Number.isFinite(size.y)||size.y<=0){disposeLittleE(scene);throw new Error('Invalid Little E bounds');}
  const center=bounds.getCenter(new T.Vector3());
  scene.position.sub(center);
  const orient=new T.Group();orient.add(scene);orient.rotation.y=-Math.PI/2;
  const root=new T.Group();root.name='little-e-model';root.add(orient);root.scale.setScalar(height/size.y);
  root.traverse(object=>{if(object instanceof T.Mesh){object.raycast=()=>{};object.frustumCulled=false;}});
  return root;
}

/** The single baked mesh has no bones. Animate the raised arm in model space
 * and close only the luminous eye pixels on the visor. */
export function createLittleEIdle(root:T.Group){
  const wave={value:0},blink={value:0};
  root.traverse(object=>{
    if(!(object instanceof T.Mesh))return;
    for(const material of Array.isArray(object.material)?object.material:[object.material]){
      (material as T.Material).onBeforeCompile=shader=>{
        shader.uniforms.armWave=wave;
        shader.uniforms.eyeBlink=blink;
        shader.vertexShader='uniform float armWave; varying vec3 mascotPosition;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          mascotPosition=position;
          float weight=smoothstep(.15,.27,position.z)*(1.-smoothstep(.07,.17,position.y));
          float angle=weight*armWave;
          vec2 limb=position.yz-vec2(-.08,.14);
          transformed.yz=vec2(-.08,.14)+mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*limb;
        `);
        shader.fragmentShader='uniform float eyeBlink; varying vec3 mascotPosition;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
          #include <map_fragment>
          vec3 p=mascotPosition;
          float face=smoothstep(.15,.19,p.x)*(1.-smoothstep(.15,.19,abs(p.z)))*smoothstep(.075,.10,p.y)*(1.-smoothstep(.23,.27,p.y));
          float cyan=smoothstep(.02,.10,diffuseColor.g-diffuseColor.r);
          float lid=smoothstep(.002,.009,abs(p.y-.15)-.10*(1.-eyeBlink));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.008,.015,.021),face*cyan*lid*eyeBlink);
        `);
      };
      material.needsUpdate=true;
    }
  });
  return (seconds:number)=>{
    const phase=seconds%6;
    blink.value=Math.exp(-Math.pow((phase-1.1)/.11,2));
    const progress=Math.min(1,Math.max(0,(phase-2.1)/2.2));
    wave.value=.19*Math.sin(progress*Math.PI*4)*Math.pow(Math.sin(progress*Math.PI),2);
  };
}

export function disposeLittleE(root:T.Object3D){
  const textures=new Set<T.Texture>(),materials=new Set<T.Material>(),geometries=new Set<T.BufferGeometry>();
  root.traverse(object=>{if(!(object instanceof T.Mesh))return;geometries.add(object.geometry);for(const material of Array.isArray(object.material)?object.material:[object.material]){materials.add(material);Object.values(material).forEach(value=>{if(value instanceof T.Texture)textures.add(value);});}});
  textures.forEach(texture=>{const image=texture.source.data;if(typeof ImageBitmap!=='undefined'&&image instanceof ImageBitmap)image.close();texture.dispose();});
  materials.forEach(material=>material.dispose());geometries.forEach(geometry=>geometry.dispose());root.removeFromParent();
}
