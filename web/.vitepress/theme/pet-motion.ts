import {onBeforeUnmount,ref,type Ref} from 'vue'
import {stride,type Point,type Leg,type Bounds,type Gait} from './pet-path'
export function usePetMotion(pos:Ref<Point>,floor:()=>number,reduced:()=>boolean,save:(persist:boolean)=>void,profile:()=>{voice:string;speed:number}){
 const gait=ref<Gait>(),direction=ref(1),falling=ref(false),greeting=ref('')
 let frame=0,voice:HTMLAudioElement|undefined,stage=0
 function cancel(){
  cancelAnimationFrame(frame);gait.value=undefined;falling.value=false
  clearTimeout(stage);voice?.pause();voice=undefined;greeting.value=''
 }
 function fall(persist=true){
  cancel()
  let vy=0,last=performance.now()
  falling.value=true
  function tick(now:number){
   const dt=Math.min(.035,(now-last)/1000);last=now
   vy+=1850*dt
   pos.value.y+=vy*dt
   if(pos.value.y>=floor()||reduced()){
    pos.value.y=floor()
    if(vy<110||reduced()){falling.value=false;save(persist);return}
    vy*=-.31
   }
   frame=requestAnimationFrame(tick)
  }
  frame=requestAnimationFrame(tick)
 }
 function greet(open:()=>void){
  cancel()
  function say(n:number){
   greeting.value=n===1?'你好呀！':'今天有什么需要我帮忙的吗？'
   const {voice:name,speed}=profile()
   function advance(){clearTimeout(stage);if(n===1)say(2);else{greeting.value='';open()}}
   stage=window.setTimeout(advance,n===1?1500:3200)
   if(name==='silent')return
   voice=new Audio('/brand/'+name+'-'+n+'.wav')
   voice.playbackRate=speed
   voice.onended=()=>{if(voice!==thisAudio)return;clearTimeout(stage);stage=window.setTimeout(advance,240)}
   const thisAudio=voice
   voice.onplaying=()=>{if(voice===thisAudio){clearTimeout(stage);stage=window.setTimeout(advance,Math.ceil(thisAudio.duration*1000/speed)+500)}}
   voice.volume=.82
   void voice.play().catch(()=>{})
  }
  say(1)

 }
 function move(legs:Leg[], bounds:Bounds, done?:()=>void){
  cancel()
  function play(index:number){
   const leg=legs[index]
   if(!leg||reduced()){gait.value=undefined;done?.();return}
   const from={...pos.value},start=performance.now()
   gait.value=leg.gait
   direction.value=leg.gait==='climb'?(from.x<innerWidth/2?1:-1):Math.sign(leg.to.x-from.x)||1
   function step(now:number){
    const t=(now-start)/leg.duration
    pos.value=stride(from,leg,t,bounds)
    if(t<1)frame=requestAnimationFrame(step)
    else play(index+1)
   }
   frame=requestAnimationFrame(step)
  }
  play(0)
 }
 onBeforeUnmount(cancel)
 return {fall,greet,cancel,move,gait,direction,falling,greeting}
}
