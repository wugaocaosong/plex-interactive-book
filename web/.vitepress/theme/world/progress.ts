import {ref,onMounted,onBeforeUnmount} from 'vue'
import {getLearning,updateLearning} from '../learning-store'
import {classicSignal,restored} from './orbit'

const classicKey='world:beacons'
const logs=['unit/monty','chapter_array_and_linkedlist','unit/lab','chapter_divide_and_conquer'].map(id=>'coach:v1:'+id)
const keys=new Set([...logs,'voyage-results','world:reports',classicKey])
const remember=(ids:number[])=>updateLearning<number[]>(classicKey,[],list=>
  [...new Set([...(Array.isArray(list)?list:[]),...ids])].filter(i=>[0,4,9,12].includes(i))
).catch(()=>{})

// Persist a compact achievement before a 60-event classic experiment log rolls off.
export function trackOrbit(){
  function onStep(event:Event) {
    const id=classicSignal((event as CustomEvent).detail)
    if(id!==undefined)void remember([id])
  }
  onMounted(()=>window.addEventListener('plex-coach-step',onStep))
  onBeforeUnmount(()=>window.removeEventListener('plex-coach-step',onStep))
}

export function useOrbit(){
  const lit=ref<number[]>([]),loaded=ref(false)
  let serial=0
  async function read(){
    const token=++serial
    const [results,classic,saved,reports]=await Promise.all([
      getLearning<unknown[]>('voyage-results',[]),
      Promise.all(logs.map(k=>getLearning<unknown[]>(k,[]))),
      getLearning<number[]>(classicKey,[]),getLearning<unknown[]>('world:reports',[])
    ])
    if(token!==serial)return
    const prior=restored([],classic.flat(),[],[])
    if(prior.length&&prior.some(i=>!Array.isArray(saved)||!saved.includes(i)))void remember(prior)
    lit.value=restored(results,classic.flat(),saved,reports)
    loaded.value=true
  }
  function changed(e:Event){
    const key=(e as CustomEvent<{id?:string}>).detail?.id
    if(!key||keys.has(key))void read()
  }
  onMounted(()=>{void read();window.addEventListener('plex-learning-changed',changed);window.addEventListener('focus',read)})
  onBeforeUnmount(()=>{++serial;window.removeEventListener('plex-learning-changed',changed);window.removeEventListener('focus',read)})
  return {lit,loaded}
}
