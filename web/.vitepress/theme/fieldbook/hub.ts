import {ref,shallowRef} from 'vue'
import {getLearning,putLearning,updateLearning} from '../learning-store'
import {localLearningKey} from '../learning-scope'
import type {Display} from '../paper/hinges'
import {missions} from '../voyage/catalog'
export type Tool='desk'|'inspect'|'tutor'|'python'|'map'|'rescue'|'ledger'|'reader'|'plate'|'travel'|'create'
export const lens=ref<Tool>(),scene=shallowRef<Display & {section:string}>({chapter:0,state:null,seed:0,challenge:false,section:missions[0].section})
export const studios=[4,7,10,11,13], depth=ref(1),light=ref(false),remember=ref(false)
export const levels=['探索','标准','研究']
export const snapshots=new Map<number,()=>Omit<Display,'chapter'>|undefined>()
let last:HTMLElement|undefined
export function launch(tool:Tool,chapter:number,state:any=null,seed=0,challenge=false,section=''){
 if(!lens.value)last=document.activeElement instanceof HTMLElement?document.activeElement:undefined
 const id=missions[chapter]?chapter:0
 const current=state==null?snapshots.get(id)?.():undefined
 if(current){state=current.state;seed=current.seed;challenge=current.challenge}
 scene.value={chapter:id,state:state?JSON.parse(JSON.stringify(state)):null,seed,challenge,section:section||missions[id].section}
 lens.value=tool
}
export function close(){
 lens.value=undefined
 const origin=last
 last=undefined
 requestAnimationFrame(()=>{if(!lens.value&&origin?.isConnected)origin.focus({preventScroll:true})})
}
export type Trace={at:number;chapter:number;section:string;kind:string;text:string;correct?:boolean;memo?:string}
export const traces=shallowRef<Trace[]>([]),notice=ref('')
export type Recall={chapter:number;at:number;idea:string}
export const recollections=shallowRef<Recall[]>([])
function onlyValid(list:Recall[]){
 return Array.isArray(list)?list.filter(r=>r&&missions[r.chapter]&&typeof r.idea==='string'&&Number.isFinite(r.at)).slice(0,32):[]
}
export function reviseRecall(chapter:number,idea:string,at=Date.now()){
 const previous=recollections.value
 const next=previous.filter(r=>r.chapter!==chapter)
 if(idea.trim())next.unshift({chapter,at,idea:idea.trim().slice(0,180)})
 const rows=recollections.value=next.slice(0,32)
 return putLearning('fieldbook:recall',rows).catch(()=>{
  if(recollections.value===rows)recollections.value=previous
  notice.value='回顾记录未保存。'
 })
}
export async function loadDesk(){
 try{light.value=localStorage.getItem(localLearningKey('light'))==='1'}catch{}
 document.documentElement.classList.toggle('plex-light',light.value)
 const [prefs,log,recall]=await Promise.all([getLearning('fieldbook:prefs',{depth:1,remember:false}),getLearning<Trace[]>('fieldbook:log',[]),getLearning<Recall[]>('fieldbook:recall',[])])
 depth.value=levels[prefs?.depth]?prefs.depth:1
 remember.value=prefs?.remember===true
 recollections.value=onlyValid(recall)
 traces.value=clean(log)
}
export function clean(log:Trace[]){
 return (Array.isArray(log)?log:[]).filter(e=>e&&missions[e.chapter]&&typeof e.kind==='string'&&typeof e.section==='string'&&typeof e.text==='string'&&Number.isFinite(e.at)).slice(0,700)
}
export async function savePrefs(){
 await putLearning('fieldbook:prefs',{depth:depth.value,remember:remember.value})
 try{localStorage.setItem(localLearningKey('light'),light.value?'1':'0')}catch{}
 document.documentElement.classList.toggle('plex-light',light.value)
 document.documentElement.dataset.readingLevel=String(depth.value)
}
export function record(kind:string,text:string,correct?:boolean,chapter=scene.value.chapter,section=scene.value.section,memo?:string){
 const row={at:Date.now(),chapter,section,kind,text:text.slice(0,1500),correct,memo}
 if(remember.value&&correct===false)void reviseRecall(chapter,memo||text,row.at)
 if(remember.value&&correct===true&&recollections.value.some(r=>r.chapter===chapter))void reviseRecall(chapter,'')
 traces.value=[row,...traces.value].slice(0,700)
 return updateLearning<Trace[]>('fieldbook:log',[],old=>[row,...clean(old)].slice(0,700)).catch(()=>{notice.value='本机存储不可用，本条仅在本次阅读中保留。'})
}
export function recommend(id:number){
 const rows=traces.value.filter(r=>r.chapter===id&&typeof r.correct==='boolean').slice(0,6)
 const good=rows.filter(r=>r.correct).length
 if(rows.length<2)return {index:1,why:'记录还少，先看完整例题，再按自己的节奏选择。'}
 if(rows.length-good>=2&&rows.slice(0,3).some(r=>!r.correct))return {index:0,why:'最近 '+rows.length+' 次判断中有 '+(rows.length-good)+' 次需要再试。先用图找出发生变化的那一步。'}
 if(good>=3&&rows.slice(0,3).every(r=>r.correct))return {index:2,why:'最近三次判断都正确。试着给出反例，或测量另一种做法。'}
 return {index:1,why:'最近 '+rows.length+' 次判断答对 '+good+' 次。先推演一遍，再运行验证。'}
}
