import {onBeforeUnmount,onMounted} from 'vue'

// A private presentation animates a temporary view. Never simulate a student's
// button presses. Discard preview state before manual interaction or departure.
type Stage = 'doors'|'ring'|'dispatch'|'orbit'|'search'
type Shot = {key:Stage;step:number}
const signal='plex:show-chapter'
export function setPreview(key:string,step:number){
 window.dispatchEvent(new CustomEvent(signal,{detail:{key,step}}))
}
export function onPreview(key:Stage,move:(step:number)=>void,restore:()=>void){
 let active=false
 function reset(){
   if(!active)return
   active=false
   restore()
 }
 function cue(event:Event){
   const shot=(event as CustomEvent<Shot>).detail
   if(shot.key!==key||shot.step<0){reset();return}
   if(document.documentElement.dataset.reel!==key)return
   active=true
   move(shot.step)
 }
 onMounted(()=>window.addEventListener(signal,cue))
 onBeforeUnmount(()=>window.removeEventListener(signal,cue))
}
export function previewStep(key:string,seconds:number){
 if(key==='orbit')return seconds>=4?1:0
 if(key==='doors')return seconds>=14?3:seconds>=8?2:seconds>=3?1:0
 if(key==='ring')return Math.max(0,Math.min(18,Math.floor((seconds-1)*1.1)))
 if(key==='dispatch')return Math.max(0,Math.min(8,Math.floor((seconds-1)/2)))
 if(key==='search')return seconds>=15?2:seconds>=7?1:0
 return -1
}