import atlas from './reader-atlas.json'
import {getLearning,updateLearning} from './learning-store'
import {ref} from 'vue'

type Visits=Record<string,{opened:string;active?:string}>
const key='reader:journey:1'
export const visits=ref<Visits>({})
export const recordError=ref(false)
export const units=atlas.flatMap(c=>c.sections)
export const core=atlas.slice(1,16).flatMap(c=>c.sections)
let pending=Promise.resolve()
export function recordVisit(id:string,active=false){
  if(!units.some(s=>s.id===id))return
  const now=new Date().toISOString()
  pending=pending.then(async()=>{
    visits.value=await updateLearning<Visits>(key,{},old=>({...old,[id]:{...old[id],opened:now,...(active?{active:now}:{})}}))
    recordError.value=false
  }).catch(()=>{recordError.value=true})
}
export async function readVisits(){
  await pending
  visits.value=await getLearning<Visits>(key,{})
}
