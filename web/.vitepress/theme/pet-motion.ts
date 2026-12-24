import {onBeforeUnmount,onMounted,ref,type Ref} from 'vue'
type Point={x:number;y:number}
export function usePetMotion(pos:Ref<Point>,floor:()=>number,canWalk:()=>boolean,reduced:()=>boolean,save:()=>void,profile:()=>{voice:string;speed:number}){
 const walking=ref(false),falling=ref(false),greeting=ref('')
 let frame=0,clock=0,voice:HTMLAudioElement|undefined,stage=0
 function cancel(){
  cancelAnimationFrame(frame);walking.value=falling.value=false
  clearTimeout(stage);voice?.pause();voice=undefined;greeting.value=''
 }
 function fall(){
  cancel()
  let vy=0,last=performance.now()
  falling.value=true
  function tick(now:number){
   const dt=Math.min(.035,(now-last)/1000);last=now
   vy+=1850*dt
   pos.value.y+=vy*dt
   if(pos.value.y>=floor()||reduced()){
    pos.value.y=floor()
    if(vy<110||reduced()){falling.value=false;save();return}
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
 function wander(){
  if(!canWalk()||walking.value||falling.value||greeting.value||reduced())return
  if(pos.value.x>innerWidth*.2&&pos.value.x<innerWidth*.7)return
  const from={...pos.value},start=performance.now()
  const dx=from.x>innerWidth/2?-1:1
  const limit=Math.max(0,Math.min(68,innerWidth*.5-(document.querySelector('.book-host')?.clientWidth||innerWidth*.72)/2-120))
  const x=dx<0?innerWidth-130-limit*Math.random():12+limit*Math.random()
  const y=Math.max(12,floor()-Math.random()*48)
  walking.value=true
  function step(now:number){
   if(!canWalk()||reduced()){walking.value=false;return}
   const t=Math.min(1,(now-start)/2100),p=(1-Math.cos(t*Math.PI))/2
   pos.value={x:from.x+(x-from.x)*p,y:from.y+(y-from.y)*p-10*Math.abs(Math.sin(t*Math.PI*6))}
   if(t<1)frame=requestAnimationFrame(step)
   else walking.value=false
  }
  frame=requestAnimationFrame(step)
 }
 onMounted(()=>{clock=window.setInterval(wander,9200)})
 onBeforeUnmount(()=>{cancel();clearInterval(clock)})
 return {fall,greet,cancel,walking,falling,greeting}
}