import { onMounted, onBeforeUnmount, ref, shallowRef } from 'vue'
import type { Point } from './pet-path'

type Options={
  enabled:()=>boolean
  canLook:()=>boolean
  center:()=>Point
  perched:()=>boolean
  section:()=>string
  awake:()=>void
}
type Lesson={section:string;action:string;kind:string;success:boolean;x:number;y:number}
type Cue={pose:string;seconds:number;words?:string;side?:number}
export function usePetLife(opts:Options){
  const gaze=shallowRef<Point>(), voiceLevel=ref(0), reaction=ref(''), side=ref(1), words=ref('')
  let recent:Point|undefined, last=0, startled=0, turned=0
  let release=0,lookAway=0
  function respond({pose,seconds,words:caption='',side:dir}:Cue){
    if(!opts.enabled())return
    clearTimeout(release)
    reaction.value=pose
    words.value=caption
    side.value=dir??(opts.center().x<innerWidth/2?1:-1)
    release=window.setTimeout(()=>{reaction.value='';words.value=''},seconds*1000)
  }
  function pointer(e:PointerEvent){
    if(e.pointerType!=='mouse'||!opts.canLook()||e.buttons!==0)return
    const now=performance.now()
    if(now-last<19)return
    const {x,y}=opts.center()
    const dx=e.clientX-x,dy=e.clientY-y,distance=Math.hypot(dx,dy)
    const speed=recent?Math.hypot(recent.x-e.clientX,recent.y-e.clientY)/(now-last):0
    recent={x:e.clientX,y:e.clientY};last=now
    if(distance>305){gaze.value=undefined;return}
    opts.awake()
    gaze.value={x:Math.tanh(dx/96),y:Math.tanh(dy/95)}
    clearTimeout(lookAway)
    lookAway=window.setTimeout(()=>gaze.value=undefined,1950)
    if(distance<125&&speed>2.5&&now-startled>3100&&!reaction.value&&!opts.perched()){
      startled=now;respond({pose:'startle',seconds:.62})
    }
  }
  function paperTurn(){
    const now=performance.now(),quick=now-turned<1400
    if(opts.perched()||quick&&turned)respond({pose:'hop',seconds:.72})
    turned=now
  }
  function coach(e:Event){
    const {action}=(e as CustomEvent).detail||{}
    if(action==='solve')respond({pose:'celebrate',seconds:1.68})
    else if(action==='retry')respond({pose:'wave',seconds:1.36})
    else if(action==='observe'&&!words.value)respond({pose:'watch',seconds:1.9})
  }
  function count(e:Event){
    const {number,exit}=(e as CustomEvent).detail||{}
    if(number)respond({pose:'point',seconds:exit?1.1:.7,words:String(number)})
  }
  const assist=shallowRef<{left:string;top:string;scale:string;transformOrigin:string;pointerEvents:'none'}>()
  let following=0
  function helpCarry(kind:'list'|'sort'){
    cancelAnimationFrame(following)
    assist.value=undefined
    if(innerWidth<960||innerHeight<600||!opts.enabled()||opts.perched()||!opts.canLook())return
    const selector=kind==='list'?'.ink-port.d':'.ink-orbit b.current'
    const items=document.querySelectorAll<HTMLElement>('.book-leaf[aria-hidden=false] '+selector+',.study-article '+selector)
    const item=[...items].find(node=>{
      const r=node.getBoundingClientRect()
      return r.height>0&&r.width>0&&r.top>80&&r.bottom<innerHeight-32
    })
    const pet=document.querySelector<HTMLElement>('.pet-character')
    if(!item||!pet||!pet.offsetWidth||!pet.offsetHeight)return
    const scale=Math.min(1,(kind==='list'?50:42)/pet.offsetWidth),start=performance.now()
    const w=pet.offsetWidth*scale,h=pet.offsetHeight*scale
    function frame(now:number){
      if(!item?.isConnected||now-start>660||!opts.enabled()||item.closest('[aria-hidden=true]')){
        assist.value=undefined
        return
      }
      const rect=item.getBoundingClientRect()
      if(!rect.width){assist.value=undefined;return}
      assist.value={
        left:Math.round(kind==='list'?rect.left-w*.74:rect.left+rect.width*.5-w*.5)+'px',
        top:Math.round(kind==='list'?rect.top+rect.height*.38-h*.57:rect.top-h*.95)+'px',
        scale:String(scale),transformOrigin:'0 0',pointerEvents:'none'
      }
      following=requestAnimationFrame(frame)
    }
    following=requestAnimationFrame(frame)
  }
  function lesson(e:Event){
    const data=(e as CustomEvent<Lesson>).detail
    if(!data||data.section!==opts.section())return
    const {kind,action,success,x,y}=data
    if(kind==='list'&&action==='prepare')helpCarry('list')
    if(kind==='sort'&&action==='advance')helpCarry('sort')
    const center=opts.center()
    if(Number.isFinite(x)&&Number.isFinite(y)){
      gaze.value={x:Math.tanh((x-center.x)/164),y:Math.tanh((y-center.y)/165)}
      clearTimeout(lookAway)
      lookAway=window.setTimeout(()=>gaze.value=undefined,1750)
    }
    const point=x<center.x?-1:1
    if(kind==='list'&&action==='prepare')respond({pose:'point',seconds:2.1,side:point,words:'D → B'})
    else if(kind==='list'&&action==='insert'&&success)respond({pose:'celebrate',seconds:2.1,words:'A → D → B'})
    else if(action==='reset')respond({pose:'watch',seconds:.78,side:point})
    else if(action==='advance')respond({pose:'point',seconds:1.05,side:point})
    else if(success)respond({pose:'celebrate',seconds:1.68})
    else respond({pose:'wave',seconds:1.7,words:kind==='list'?'B 呢？':'再试一次！'})
  }
  function input(e:Event){
    const {level}=(e as CustomEvent).detail||{}
    voiceLevel.value=Number.isFinite(level)?Math.max(0,Math.min(1,level)):0
  }
  function connection(e:Event){
    const {device,connected}=(e as CustomEvent).detail||{}
    if(!['camera','microphone','xiaozhi'].includes(device)||typeof connected!=='boolean')return
    if(connected)respond({pose:'wave',seconds:1.36,words:device==='xiaozhi'?'你好，小智！':''})
    else respond({pose:'watch',seconds:1.6,words:device==='xiaozhi'?'小智已离线':'设备已断开'})
  }
  const events:Record<string,EventListener>={
    'plex-leaf-turn':paperTurn,'plex-coach-step':coach,'plex-ring-count':count,
    'plex-lesson-move':lesson,'plex-input-level':input,'plex-device-connection':connection,
  }
  onMounted(()=>{
    for(const [key,fn] of Object.entries(events))window.addEventListener(key,fn)
    window.addEventListener('pointermove',pointer,{passive:true})
  })
  function clear(){
    cancelAnimationFrame(following);assist.value=undefined
    clearTimeout(release);clearTimeout(lookAway)
    reaction.value='';gaze.value=undefined;words.value=''
  }
  onBeforeUnmount(()=>{
    clear()
    for(const [key,fn] of Object.entries(events))window.removeEventListener(key,fn)
    window.removeEventListener('pointermove',pointer)
  })
  return {assist,gaze,voiceLevel,reaction,side,words,clear}
}
