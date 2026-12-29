import {ref,onMounted,onBeforeUnmount} from 'vue'
import {localLearningKey} from '../learning-scope'

export function useToolbars(){
 const fixedTools=ref(false),showTools=ref(false)
 const key=()=>localLearningKey('reading-dock')
 function toggleTools(){
  fixedTools.value=!fixedTools.value
  showTools.value=false
  try{localStorage.setItem(key(),fixedTools.value?'1':'0')}catch{}
 }
 function hover(e:PointerEvent){
  if(e.pointerType==='touch'||fixedTools.value)return
  const el=e.target as Element
  showTools.value=e.clientY<84||innerHeight-e.clientY<68||Math.min(e.clientX,innerWidth-e.clientX)<Math.max(85,innerWidth*.075)||!!el.closest?.('.reader-rail,.section-heading,.bottom-navigation')
 }
 function keyboard(e:KeyboardEvent){
  if(e.key==='Tab')showTools.value=true
  if(e.key==='Escape')showTools.value=false
 }
 function tap(e:PointerEvent){
  if(e.pointerType!=='touch'||(e.target as Element).closest?.('button,a,input,textarea,[role=button],dialog,canvas,[contenteditable]'))return
  showTools.value=!showTools.value
 }
 onMounted(()=>{
  try{fixedTools.value=localStorage.getItem(key())==='1'}catch{}
  // A pointer may already rest on an edge when the first painted page replaces the loader.
  window.addEventListener('pointerover',hover,{capture:true,passive:true})
  window.addEventListener('pointermove',hover,{capture:true,passive:true})
  window.addEventListener('pointerup',tap,{passive:true})
  window.addEventListener('keydown',keyboard,true)
 })
 onBeforeUnmount(()=>{
  window.removeEventListener('pointerover',hover,true)
  window.removeEventListener('pointermove',hover,true)
  window.removeEventListener('pointerup',tap)
  window.removeEventListener('keydown',keyboard,true)
 })
 return {fixedTools,showTools,toggleTools}
}
