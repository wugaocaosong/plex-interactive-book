<script setup lang="ts">
import {ref,onMounted,onBeforeUnmount,watch} from 'vue';
import {AnimationMixer,AnimationAction,Scene,OrthographicCamera,DirectionalLight,HemisphereLight,WebGLRenderer,Mesh,Clock,Object3D,SRGBColorSpace} from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
const props=defineProps<{state:string;idle?:string;listening?:boolean;paused?:boolean;direction?:number}>();
const surface=ref<HTMLCanvasElement>(),ready=ref(false);let renderer:WebGLRenderer|undefined,model:Object3D|undefined,mixer:AnimationMixer|undefined,action:AnimationAction|undefined;
const clips=new Map<string,AnimationAction>(),clock=new Clock(),scene=new Scene(),camera=new OrthographicCamera(-1.04,1.04,1.25,-1.25,.01,20);
let disposed=false,frame=0,visible=true,observer:IntersectionObserver|undefined,query:MediaQueryList;
function choose(){if(!mixer)return;const state=props.state;
 const name=props.listening?'Listen':state==='thinking'?'Think':state==='encourage'?'Encourage':state==='answer'?'Point':state==='error'?'Dismiss':state==='grabbed'?'Encourage':props.idle==='peek'?'Listen':'Idle';
 const expression=props.listening?'Curious':state==='thinking'?'Focus':state==='error'?'Puzzled':state==='answer'?'Happy':state==='grabbed'?'Surprised':name==='Encourage'?'Encourage':name==='Listen'?'Curious':'';
 const next=clips.get(name);if(next && next!==action){action?.fadeOut(.18);next.reset().fadeIn(.18).play();action=next;}
 model?.traverse(o=>{const mesh=o as Mesh;if(o.name.startsWith('Expression'))o.visible=!!expression;if(!mesh.morphTargetInfluences||!mesh.morphTargetDictionary)return;for(const [key,i] of Object.entries(mesh.morphTargetDictionary))mesh.morphTargetInfluences[i]=Number(key===expression);});
 renderer?.render(scene,camera);
}
function animate(){cancelAnimationFrame(frame);if(disposed||!ready.value||!visible||document.hidden)return;
 if(!props.paused&&!query.matches){mixer?.update(Math.min(clock.getDelta(),.08));frame=requestAnimationFrame(animate);}
 renderer?.render(scene,camera);}
function disposeModel(root:Object3D){root.traverse(o=>{const m=o as Mesh;if(m.isMesh){m.geometry.dispose();for(const mat of [m.material].flat())mat.dispose();}});}
watch(()=>[props.state,props.idle,props.listening,props.paused],()=>{choose();animate();});
onMounted(async()=>{query=matchMedia('(prefers-reduced-motion: reduce)');try{
 renderer=new WebGLRenderer({canvas:surface.value,alpha:true,antialias:true,powerPreference:'low-power'});renderer.setClearColor(0x000000,0);renderer.setSize(160,192,false);renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=SRGBColorSpace;
 camera.position.set(.62,1.43,5);camera.lookAt(0,1.22,0);scene.add(new HemisphereLight(0xfffcf3,0xa4afba,1.65));const light=new DirectionalLight(0xfff3dd,1.75);light.position.set(-2,4,4);scene.add(light);
 const gltf=await new GLTFLoader().loadAsync('/brand/handbook-e/xiao-e.glb');if(disposed){disposeModel(gltf.scene);return;}model=gltf.scene;scene.add(model);mixer=new AnimationMixer(model);for(const c of gltf.animations)clips.set(c.name,mixer.clipAction(c));ready.value=true;choose();animate();
 observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;animate();});observer.observe(surface.value!);query.addEventListener('change',animate);document.addEventListener('visibilitychange',animate);
 }catch{ready.value=false;}});
onBeforeUnmount(()=>{disposed=true;cancelAnimationFrame(frame);observer?.disconnect();query?.removeEventListener('change',animate);document.removeEventListener('visibilitychange',animate);mixer?.stopAllAction();if(model){mixer?.uncacheRoot(model);disposeModel(model);}renderer?.dispose();});
</script>
<template>
  <span class="handbook-robot robot-rig" :class="{'at-rest':state==='idle' && !listening && !paused}" :data-state="state" :data-idle="idle || 'none'" :data-renderer="ready?'glb':'portrait'">
    <img v-show="!ready" src="/brand/handbook-e/portrait.png" alt="" draggable="false"/>
    <canvas ref="surface" v-show="ready" aria-hidden="true" @webglcontextlost.prevent="ready=false"/>
  </span>
</template>
<style scoped>
.handbook-robot {display:block;width:100%;position:relative;pointer-events:none}
.handbook-robot canvas,.handbook-robot img {display:block;width:100%;height:100%;object-fit:contain}
@media (prefers-reduced-motion:no-preference) {
  .handbook-robot.at-rest {animation:xiao-e-hover 5.2s ease-in-out infinite}
}
@keyframes xiao-e-hover {
  0%,100% {transform:translateY(0) rotate(-.3deg)}
  50% {transform:translateY(-3px) rotate(.3deg)}
}
</style>
