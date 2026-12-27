import {ref,watch} from 'vue'
import {localLearningKey} from '../learning-scope'
import {scene,notice} from './hub'
// Keep unsent text local to this tab. It is never part of the cloud archive.
export function scratch(key:string,parts=()=>scene.value.section){
 const id=()=>localLearningKey('fieldbook-draft:'+parts()+':'+key)
 function restore(){try{return sessionStorage.getItem(id())||''}catch{return ''}}
 const text=ref(restore())
 watch(parts,()=>{text.value=restore()},{flush:'sync'})
 watch(text,value=>{
  try{if(value)sessionStorage.setItem(id(),value);else sessionStorage.removeItem(id())}catch{notice.value='浏览器无法暂存草稿，离开前请保存。'}
 },{flush:'sync'})
 return text
}
