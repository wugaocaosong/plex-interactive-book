import {computed,nextTick,onBeforeUnmount,ref,shallowRef,watch} from 'vue'
import {useRouter} from 'vitepress'
import {launch,close,lens} from '../fieldbook/hub'
import {classroomPaused} from '../classroom/state'
import {flushLearning} from '../learning-flush'
import {projection,reducedMotion} from './projection'
import {sound} from './sound'
import {voyageURL} from '../voyage/catalog'

export const stops=[
 ['星轨书库',15,'原版封面'],['约瑟夫环',30,''],['链表拆接',25,''],['哈希寻址',35,'请教小 E'],
 ['Python 排序',30,''],['双舰救援',45,'星图'],['课堂互动',30,''],['成长星图',20,'研究档案']
] as const
export function useTour(opts:{
 authorize:(fn:()=>Promise<void>)=>Promise<void>
 prepare:()=>void
 present:(id:number,url:string)=>Promise<void>
 room:(visible:boolean)=>void
 active:(value:boolean)=>void
}){
 const router=useRouter()
 const stage=ref(-1),onTour=computed(()=>stage.value>=0),intro=ref<'start'|'end'>()
 const anchor=shallowRef<HTMLElement>(), idle=ref(false),elapsed=ref(0)
 let observer:MutationObserver|undefined,timeout=0,clock=0,ownsFullscreen=false
 function reveal(){
   clearTimeout(timeout);idle.value=false
   if(matchMedia('(hover:hover)').matches)timeout=window.setTimeout(()=>idle.value=true,4200)
 }
 function attach(){
   // A modal dialog moves to the browser top layer. Keep the same navigation
   // available inside it without weakening its focus trap.
   const modal=Array.from(document.querySelectorAll<HTMLDialogElement>('dialog:modal')).at(-1)
   anchor.value=modal??document.body
 }
 watch(onTour,v=>{
   opts.active(v)
   document.documentElement.classList.toggle('plex-showtime',v)
   if(v){
    observer=new MutationObserver(attach)
    observer.observe(document.body,{childList:true,subtree:true,attributeFilter:['open']})
    attach()
   }else{
    observer?.disconnect();anchor.value=undefined
   }
 },{flush:'sync'})
 function clean(){
   clearInterval(clock);clearTimeout(timeout)
   projection.curtain=false
   if(stage.value===6)opts.room(false)
   if(lens.value)close()
 }
 function stop(){
   if(onTour.value){clean();intro.value=undefined;stage.value=-1}
   if(ownsFullscreen&&document.fullscreenElement===document.documentElement)void document.exitFullscreen().catch(()=>{})
   ownsFullscreen=false
 }
 function full(){
   if(!document.fullscreenElement&&document.fullscreenEnabled)void document.documentElement.requestFullscreen().then(()=>{ownsFullscreen=true}).catch(()=>{})
 }
 async function open(i:number){
   if(classroomPaused.value)throw Error('课堂暂停中，请等老师恢复。')
   clean();opts.prepare()
   stage.value=i;elapsed.value=0
   await flushLearning()
   await nextTick()
   if(stage.value!==i)return
   if(i===0)await router.go('/library/')
   else if(i===1||i===3)await opts.present(i===1?4:6,voyageURL(i===1?4:6))
   else if(i===2)launch('plate',4,null,0,false,'chapter_array_and_linkedlist/linked_list')
   else if(i===4)launch('python',11)
   else if(i===5)launch('rescue',16)
   else if(i===6)opts.room(true)
   else if(i===7)launch('map',16)
   if(stage.value!==i)return
   clock=window.setInterval(()=>elapsed.value++,1000)
   reveal()
 }
 function to(i:number){
  if(i<0||classroomPaused.value)return
  return opts.authorize(async()=>{
   try{
    if(i>=stops.length){
      if(reducedMotion()){stop();return}
      clean();intro.value='end';projection.curtain=true;return
    }
    await open(i)
   }catch(e){stop();throw e}
  })
 }
 function start(){
   if(classroomPaused.value)return
   if(reducedMotion()){void to(0);return}
   return opts.authorize(async()=>{
     opts.prepare();stage.value=0
     intro.value='start';projection.curtain=true
   })
 }
 function skip(){
   const phase=intro.value
   if(!phase)return
   intro.value=undefined;projection.curtain=false
   if(phase==='end')stop()
   else void to(0)
 }
 function secondary(){
   return opts.authorize(async()=>{
    const i=stage.value
    if(lens.value){close();await nextTick()}
    if(i===0){sound('page');await router.go('/read/cover')}
    if(i===3)launch('tutor',6)
    if(i===5)launch('map',16)
    if(i===7)launch('ledger',16)
    reveal()
   })
 }
 onBeforeUnmount(stop)
 return {anchor,stage,onTour,idle,intro,elapsed,start,skip,to,stop,secondary,reveal,full}
}
