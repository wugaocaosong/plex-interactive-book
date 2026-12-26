import {computed,ref,nextTick,watch,onMounted,onBeforeUnmount} from 'vue'
import {projection,exitProjection,reducedMotion} from './projection'
import {sound} from './sound'
import {missionKind} from './leaves'

export type Exhibit = {id:number;name:string;image:string;subject:string}
export function useDirector(labs:Exhibit[],present:(id:number,url:string)=>Promise<void>,close:()=>void) {
 const film=ref<'overture'|'travel'|'closing'|'credits'>()
 const selected=ref(labs[0]),previous=ref<Exhibit>()
 const cinema=computed(()=>projection.chapter>=0)
 const idle=ref(false)
 let timer=0,serial=0,skip: (()=>void)|undefined
 const delay=(ms:number)=>new Promise<void>(resolve=>{
   const finish=()=>{clearTimeout(id);if(skip===finish)skip=undefined;resolve()}
   const id=window.setTimeout(finish,ms)
   skip=finish
 })
 function interact(){
   if(!cinema.value)return
   clearTimeout(timer)
   idle.value=false;projection.tools=true
   if(!reducedMotion()&&matchMedia('(hover:hover)').matches)timer=window.setTimeout(()=>{
     if(document.querySelector('.film-desk :focus-visible, #plex-cinema :is(.paper-bar,.vx-line,.vx-foot) :focus-visible, #plex-cinema .chronograph, #plex-cinema .vx-panel'))return
     idle.value=true;projection.tools=false
   },3000)
 }
 function leave(){
   serial++;skip?.();clearTimeout(timer)
   projection.curtain=false;film.value=undefined;exitProjection()
 }
 function interrupt(){
   if(film.value==='closing'){skip?.();film.value='credits'}
   else if(film.value==='credits')leave()
   else skip?.()
 }
 function changeLens(lens:typeof projection.lens){projection.lens=lens;interact()}
 function mount(id:number){
   projection.chapter=id
   projection.lens='front';projection.leaving=false
   interact()
 }
 // A real chapter may arrive after the route. Never show an empty projection on slow disks.
 async function waitFor(id:number,seq:number){
   const selector='.paper-ready.paper-'+missionKind(id)+' .paper-live '+(id===4?'.ring-paper':'[data-voyage-chapter="'+id+'"] > *')
   const deadline=performance.now()+9000
   while(seq===serial){
     if(document.querySelector(selector))return
     if(performance.now()>deadline)throw Error('书页还未展开。请重新选择该实验。')
     await new Promise<void>(resolve=>window.setTimeout(resolve,65))
   }
 }
 async function visit(id:number,url:string,from:number,mode:'plain'|'cinema'|'opening'='plain'){
   const next=labs.find(l=>l.id===id)
   const was=cinema.value
   const project=!!next&&(mode!=='plain'||was)
   const opening=mode==='opening'
   const motion=!reducedMotion()
   const seq=++serial
   previous.value=labs[from]
   if(next)selected.value=next
   close()
   document.querySelector<HTMLButtonElement>('.paper-expanded .paper-zoom')?.click()
   if(was&&motion){
     projection.leaving=true
     sound('fold')
     await delay(300)
     if(seq!==serial)return
   }
   if(next&&motion&&(opening||project||from>=0&&labs[from].id!==id)){
     film.value=opening?'overture':'travel'
     projection.curtain=true
     sound(opening?'page':'orbit')
     await nextTick()
   }
   try{
     if(!project)exitProjection()
     const span=film.value?(opening?2800:930):0
     const wait=span?delay(span):Promise.resolve()
     if(film.value)await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))
     if(seq!==serial)return
     await present(id,url)
     if(project)await waitFor(id,seq)
     await wait
     if(seq!==serial)return
     if(project){
       mount(id)
       await nextTick()
       const node=document.querySelector<HTMLElement>('#plex-cinema .paper-spread')
       if(!node)throw Error('请在正文实验页重新开启放映。')
       node.focus({preventScroll:true})
       if(motion)sound('lift')
     }
   }catch(error){leave();throw error}
   finally{
     if(seq===serial){projection.curtain=false;film.value=undefined;projection.leaving=false}
   }
 }
 async function end(){
   const seq=++serial
   close()
   projection.curtain=true
   if(!reducedMotion()){
     projection.leaving=true
     sound('fold')
     await delay(360)
     if(seq!==serial)return
     film.value='closing'
     sound('page')
     await delay(3900)
     if(seq!==serial)return
   }
   film.value='credits'
   sound('success')
 }
 function clock(){document.querySelector<HTMLButtonElement>('#plex-cinema .clock-open')?.click();interact()}
 function repeatCue(){
   const el=document.querySelector<HTMLElement>('#plex-cinema .paper-spread')
   if(!el||reducedMotion())return
   el.classList.remove('film-rerise')
   void el.offsetHeight
   el.classList.add('film-rerise')
   sound('lift')
 }
 watch(()=>projection.chapter,n=>{document.body.classList.toggle('in-projection',n>=0)})
 onMounted(()=>{
   window.addEventListener('pointermove',interact,{passive:true})
   window.addEventListener('pointerdown',interact,{passive:true})
   window.addEventListener('focusin',interact)
   window.addEventListener('popstate',leave)
 })
 onBeforeUnmount(()=>{
   window.removeEventListener('pointermove',interact)
   window.removeEventListener('pointerdown',interact)
   window.removeEventListener('focusin',interact)
   window.removeEventListener('popstate',leave)
   leave();document.body.classList.remove('in-projection')
 })
 return {visit,leave,interrupt,idle,cinema,film,selected,previous,changeLens,clock,repeatCue,end,interact}
}
