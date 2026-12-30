<script setup lang="ts">
import {ref,onMounted,onBeforeUnmount,watch} from 'vue';
import {AnimationMixer,AnimationAction,Scene,OrthographicCamera,DirectionalLight,HemisphereLight,WebGLRenderer,Mesh,Clock,Object3D,SRGBColorSpace} from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {petClip,gestureClip,isGesture} from './pet-poses'
import {glovePose} from './little-e'
import type {Gait} from './pet-path'
const props=defineProps<{state:string;idle?:string;listening?:boolean;paused?:boolean;direction?:number;gaze?:{x:number;y:number};level?:number;portal?:boolean}>();
const surface=ref<HTMLCanvasElement>(),ready=ref(false);let renderer:WebGLRenderer|undefined,model:Object3D|undefined,mixer:AnimationMixer|undefined,action:AnimationAction|undefined;
const clips=new Map<string,AnimationAction>(),clock=new Clock(),scene=new Scene(),camera=new OrthographicCamera(-1.04,1.04,1.25,-1.25,.01,20);
let disposed=false,frame=0,visible=true,observer:IntersectionObserver|undefined,query:MediaQueryList;
let skull:Object3D|undefined,lookX=0,lookY=0
let priorPose: Object3D['quaternion']|undefined
let hands:ReturnType<typeof glovePose>,poseStart=0
function choose(){
 poseStart=performance.now()
 if(!mixer)return
 const state=props.state,side=(props.direction??1)<0?-1:1
 const travel=['run','walk','fly','climb'].includes(state)
 const gesture=isGesture(state)
 const name=travel||gesture?state+side:props.listening?'Listen':state==='thinking'?'Think':state==='encourage'?'Encourage':state==='answer'?'Point':state==='error'?'Dismiss':props.idle==='peek'?'Listen':props.idle==='wave'?'Point':props.idle==='stretch'?'Encourage':props.idle==='tablet'?'Think':'Idle'
 if(!clips.has(name)){
   if(gesture)clips.set(name,mixer.clipAction(gestureClip(state,side)))
   else if(travel)clips.set(name,mixer.clipAction(petClip(state as Exclude<Gait,'pull'>,side)))
 }
 const faces:Record<string,string>={fly:'Happy',climb:'Focus',run:'Curious',grabbed:'Surprised',falling:'Surprised',landing:'Puzzled',watch:'Curious',startle:'Surprised',nap:'Focus',pull:'Focus',hop:'Surprised',seated:'Happy',wave:'Happy',celebrate:'Encourage',point:'Curious',thinking:'Focus',error:'Puzzled',answer:'Happy'}
 const expression=faces[state]??(props.listening?'Curious':name==='Encourage'?'Encourage':name==='Listen'?'Curious':'')
 const next=clips.get(name)
 if(next && next!==action){action?.fadeOut(.14);next.reset().fadeIn(.14).play();action=next}
 model?.traverse(o=>{const mesh=o as Mesh;if(o.name.startsWith('Expression'))o.visible=!!expression;if(!mesh.morphTargetInfluences||!mesh.morphTargetDictionary)return;for(const [key,i] of Object.entries(mesh.morphTargetDictionary))mesh.morphTargetInfluences[i]=Number(key===expression)})
}
function animate(){
 cancelAnimationFrame(frame)
 if(disposed||!ready.value||!visible||document.hidden)return
 const frameDelta=Math.min(clock.getDelta(),.08)
 if(!props.paused&&!query.matches){
   const dt=frameDelta
   if(skull&&priorPose)skull.quaternion.copy(priorPose)
   mixer?.update(dt)
   if(skull){
     // Three skips unchanged channels. Restore the clean quaternion before
     // each update so a stationary gaze cannot accumulate on a static pose.
     priorPose??=skull.quaternion.clone()
     priorPose.copy(skull.quaternion)
     const follow=props.state==='idle'||props.state==='watch'||props.state==='seated'
     const gain=1-Math.exp(-dt*11)
     lookX+=((follow?props.gaze?.x??0:0)-lookX)*gain
     lookY+=((follow?props.gaze?.y??0:0)-lookY)*gain
     skull.rotateY(lookX*.41);skull.rotateX(lookY*.27);skull.rotateZ(-lookX*.1)
     if(props.portal&&props.state==='error')skull.rotateZ(.22)
   }
   frame=requestAnimationFrame(animate)
 }
 if(props.portal&&model){
   const age=(performance.now()-poseStart)*.001
   const cover=hands?.(props.state,query.matches?1:frameDelta)||0
   const spin=props.state==='celebrate'&&!query.matches?2*Math.PI*(.5-.5*Math.cos(Math.PI*Math.min(1,age/.85))):0
   model.rotation.y=spin+.12*(1-cover)
   if(props.state==='idle'||props.state==='cover'){
     const screen=model.getObjectByName('ExpressionScreen')
     if(screen)screen.visible=cover>.78
   }
 }
 renderer?.render(scene,camera)
}
function disposeModel(root:Object3D){root.traverse(o=>{const m=o as Mesh;if(m.isMesh){m.geometry.dispose();for(const mat of [m.material].flat())mat.dispose();}});}
watch(()=>[props.state,props.idle,props.listening,props.paused,Math.sign(props.direction??0)],()=>{choose();animate();});
onMounted(async()=>{query=matchMedia('(prefers-reduced-motion: reduce)');try{
 renderer=new WebGLRenderer({canvas:surface.value,alpha:true,antialias:true,powerPreference:'low-power'});renderer.setClearColor(0x000000,0);renderer.setSize(props.portal?(surface.value!.closest('.greeter')?760:260):160,props.portal?(surface.value!.closest('.greeter')?760:260):192,false);renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=SRGBColorSpace;
 if(props.portal){camera.left=-1.45;camera.right=1.45;camera.top=1.45;camera.bottom=-1.45;camera.updateProjectionMatrix()}
 camera.position.set(props.portal?0:.62,props.portal?1.22:1.43,5);camera.lookAt(0,1.22,0);scene.add(new HemisphereLight(0xfffcf3,0xa4afba,1.65));const light=new DirectionalLight(0xfff3dd,1.75);light.position.set(-2,4,4);scene.add(light);
 const gltf=await new GLTFLoader().loadAsync('/brand/handbook-e/xiao-e.glb');if(disposed){disposeModel(gltf.scene);return;}model=gltf.scene;if(props.portal)hands=glovePose(model);skull=model.getObjectByName("Head");scene.add(model);mixer=new AnimationMixer(model);for(const c of gltf.animations)clips.set(c.name,mixer.clipAction(c));ready.value=true;choose();animate();
 observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;animate();});observer.observe(surface.value!);query.addEventListener('change',animate);document.addEventListener('visibilitychange',animate);
 }catch{ready.value=false;}});
onBeforeUnmount(()=>{disposed=true;cancelAnimationFrame(frame);observer?.disconnect();query?.removeEventListener('change',animate);document.removeEventListener('visibilitychange',animate);mixer?.stopAllAction();if(model){mixer?.uncacheRoot(model);disposeModel(model);}renderer?.dispose();});
</script>
<template>
  <span class="handbook-robot robot-rig" :class="{'at-rest':state==='idle' && !listening && !paused}" :data-state="state" :data-idle="idle || 'none'" :data-renderer="ready?'glb':'portrait'">
    <i v-if="level && level>0.003 && !paused" class="e-pickup" aria-hidden="true" :style="{opacity:Math.min(1,.18+level*8),'--e-db':1+Math.min(1.3,level*7)}"></i>
    <img v-show="!ready" :src="portal&&state==='cover'?'/brand/handbook-e/cover.webp':'/brand/handbook-e/portrait.png'" alt="" draggable="false"/>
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
.e-pickup{position:absolute;inset:40% 12% auto 12%;height:9%;pointer-events:none}
.e-pickup:before,.e-pickup:after{content:"";position:absolute;width:12%;height:100%;border-radius:99px;box-shadow:0 0 7px 3px #2dffebbf;background:#befffb;transform:scale(var(--e-db));transition:transform .12s}
.e-pickup:before{left:0}.e-pickup:after{right:0}
@media(prefers-reduced-motion:reduce){.e-pickup:after,.e-pickup:before{transform:none}}
</style>
