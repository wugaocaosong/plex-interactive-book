import {onMounted,onBeforeUnmount,ref,shallowRef,watch} from 'vue'
import {PinchLens} from './pinch-lens'
import {openPalm,type HandPoint,type TurnDirection} from './reader-controls'

type Mark={x:number;y:number;scale:number}
type Pulse={id:number;direction:TurnDirection;source:'gesture'|'voice'|'keyboard';left:number;top:number}
export function useInputFeedback(){
  const palm=ref(''),trail=ref(''),lens=shallowRef<Mark>(),allowZoom=ref(false)
  const pulse=shallowRef<Pulse>()
  const pinch=new PinchLens()
  let recent:string[]=[],expires=0,resetTimer=0,id=0,host:HTMLElement|undefined
  let savedOrigin='',savedScale='',savedTransition=''
  function resetZoom(){
    clearTimeout(resetTimer)
    if(host){
      host.style.scale=savedScale
      host.style.transformOrigin=savedOrigin
      host.style.transition=savedTransition
      host=undefined
    }
    lens.value=undefined
    pinch.reset()
  }
  function reset(){
    resetZoom()
    recent=[];palm.value='';trail.value=''
  }
  function focus(mark:Mark) {
    if(!host){
      const sheet=document.querySelector<HTMLElement>('.book-holder:not(.loading)')
      if(!sheet||sheet.getBoundingClientRect().height<90||document.querySelector('.paper-expanded,.in-projection'))return
      host=sheet
      savedOrigin=sheet.style.transformOrigin;savedScale=sheet.style.scale;savedTransition=sheet.style.transition
      if(!matchMedia('(prefers-reduced-motion:reduce)').matches)sheet.style.transition='scale .14s ease'
      sheet.style.transformOrigin=(mark.x*100)+'% '+(mark.y*100)+'%'
    }
    host.style.scale=String(mark.scale)
    lens.value=mark
    clearTimeout(resetTimer)
    resetTimer=window.setTimeout(resetZoom,700)
  }
  function frame(hands:HandPoint[][],now:number){
    const h=hands[0]
    if(hands.length!==1||h.length!==21){reset();return false}
    if(allowZoom.value){
      const mark=pinch.update(h,now)
      if(mark){palm.value='';trail.value='';recent=[];focus(mark);return true}
      if(lens.value)resetZoom()
    }
    if(!openPalm(h)){recent=[];palm.value='';trail.value='';return false}
    const xy=(i:number)=>Math.round((1-h[i].x)*160)+','+Math.round(h[i].y*120)
    palm.value=[0,1,2,3,4,3,2,5,6,7,8,7,6,5,9,10,11,12,11,10,9,13,14,15,16,15,14,13,17,18,19,20,19,18,17,0,5].map(xy).join(' ')
    recent.push(xy(8));recent=recent.slice(-9)
    trail.value=recent.join(' ')
    return false
  }
  function turn(e:Event){
    const {source,direction}=(e as CustomEvent).detail||{}
    if(!['keyboard','gesture','voice'].includes(source)||!['previous','next'].includes(direction))return
    resetZoom()
    const rect=document.querySelector('.book-holder,.study-reader')?.getBoundingClientRect()
    const x=direction==='next'?(rect?.right||innerWidth)-18:(rect?.left||0)+18
    pulse.value={id:++id,source,direction,left:Math.max(26,Math.min(innerWidth-26,x)),top:Math.min(innerHeight-60,(rect?.bottom||innerHeight)-25)}
    clearTimeout(expires)
    expires=window.setTimeout(()=>pulse.value=undefined,840)
  }
  function audio(level:number){
    window.dispatchEvent(new CustomEvent('plex-input-level',{detail:{level}}))
  }
  function connection(device:'camera'|'microphone',connected:boolean){
    window.dispatchEvent(new CustomEvent('plex-device-connection',{detail:{device,connected}}))
  }
  function escape(e:KeyboardEvent){if(e.key==='Escape'&&lens.value)resetZoom()}
  watch(allowZoom,reset)
  onMounted(()=>{
    window.addEventListener('plex-control-turn',turn)
    window.addEventListener('plex-leaf-turn',resetZoom)
    window.addEventListener('keydown',escape)
    window.addEventListener('resize',resetZoom)
  })
  onBeforeUnmount(()=>{
    clearTimeout(expires)
    reset()
    window.removeEventListener('plex-control-turn',turn)
    window.removeEventListener('plex-leaf-turn',resetZoom)
    window.removeEventListener('keydown',escape)
    window.removeEventListener('resize',resetZoom)
  })
  return {pulse,lens,palm,trail,allowZoom,frame,reset,audio,connection,resetZoom}
}
