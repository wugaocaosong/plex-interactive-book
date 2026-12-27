import {ref} from 'vue'
import {validateBackup, allLearning, type LearningRecord as Row} from '../learning-store'
import {flushLearning} from '../learning-flush'
import {learningScope, learningKey, localLearningKey} from '../learning-scope'
import {owner,request,role,message,type Save,type Revision} from './api'

// A separate IndexedDB protects the three-way merge ancestor and previous local snapshot.
// These records must never be included in exports or uploaded as normal learner data.
type CloudState={base?:Revision;undo?:Row[];apply?:{original:Row[];next:Row[]}}
const syncKey=localLearningKey('cloud:consent')
const safe=/^(?:reading$|preferences$|language$|bookmarks$|(?:bookmark|reader|annotation|blackboard|attempt|chapter-quiz|chapter12|archive|progress|quiz|code-history|draft|lab-run|lab|voyage|simulation|activity|h5p|prompt|lesson|forecast|coach|unit|fieldbook|world|archive|proof|python|research|atlas|lab-history|chapter|exercise|achievement|timeline|note|quicknote|journey|memory|tutor-progress|field|study|algorithm)(?:-|:))/
const mirror=/^(paper:(?:merge|doors|ring|dispatch):v1|field:[\w-]+:1|studio:draft:\d+|report:[\w/-]+)$/
const aux=(key:string)=>mirror.test(key.slice('local:'.length)) && key.startsWith('local:')
const eligible=(key:string)=>key.length<=362&&safe.test(key)&&!/(?:^|:|-)(?:chat|password|api[_-]?key|secret|token|session|auth)(?:$|:|-)/i.test(key)
function keys(rows:Row[]){return new Map(rows.map(r=>[r.id,r]))}
function val(row?:Row){
 // JSON encoders may return keys in a different order. Array order remains significant.
 return row===undefined?null:JSON.stringify(row.value,(_,v)=>
   v && typeof v==='object' && !Array.isArray(v)
    ?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v)
}
function same(a:Row[],b:Row[]){
 const lookup=keys(a)
 return lookup.size===b.length&&b.every(r=>val(lookup.get(r.id))===val(r))
}
const when=()=>new Date().toISOString()
const assertAccount=()=>{
 if(!owner||role()!=='student'||JSON.parse(sessionStorage.getItem('plex-account')||'{}').id!==owner)throw Error('请使用本人的学生账号登录后再同步。')
}
function validate(rows:Row[]){
 if(!Array.isArray(rows)||rows.some(r=>!r||typeof r.id!=='string'||(!eligible(r.id)&&!(aux(r.id)&&typeof r.value==='string')))||keys(rows).size!==rows.length)
   throw Error('存档含未知或重复记录，已取消载入。')
 validateBackup({format:'plex-learning',book:'plex-interactive-book',version:3,records:rows})
 return rows
}
function localSnapshot(){
 const rows:Row[]=[]
 for(let i=0;i<localStorage.length;i++){
  const raw=localStorage.key(i)
  if(!raw?.startsWith(localLearningKey('')))continue
  const key=raw.slice(localLearningKey('').length)
  if(mirror.test(key))rows.push({id:'local:'+key,value:localStorage.getItem(raw),updatedAt:when()})
 }
 return rows
}
async function collect(flush=false){
 assertAccount()
 if(flush)await flushLearning()
 const records=await allLearning()
 return validate([...records.filter(r=>eligible(r.id)),...localSnapshot()])
}

function transaction<T>(name:string,store:string,mode:IDBTransactionMode,exec:(store:IDBObjectStore,finish:(v:T)=>void,reject:(e:Error)=>void)=>void){
 return new Promise<T>((resolve,reject)=>{
  const req=indexedDB.open(name,1)
  req.onupgradeneeded=()=>req.result.createObjectStore(store,{keyPath:'id'})
  req.onerror=()=>reject(req.error)
  req.onsuccess=()=>{
   const db=req.result,tx=db.transaction(store,mode)
   let data:T
   tx.oncomplete=()=>{db.close();resolve(data)}
   tx.onabort=()=>{db.close();reject(tx.error||Error('本机读写失败，请重试。'))}
   function abort(e:Error){reject(e);tx.abort()}
   try{exec(tx.objectStore(store),v=>data=v,abort)}catch(e){abort(e as Error)}
  }
 })
}
function readState(){
 return transaction<CloudState>('plex-sync','history','readonly',(s,end)=>{
   const req=s.get(learningScope)
   req.onsuccess=()=>end(req.result?.data??{})
 })
}
function writeState(state:CloudState){
 return transaction<void>('plex-sync','history','readwrite',(s,end)=>{
   s.put({id:learningScope,data:JSON.parse(JSON.stringify(state))})
   end()
 })
}
function mirrorStorage(before:Row[],after:Row[]){
 const ids=keys(after)
 for(const r of before){
   if(!ids.has(r.id)){
     if(aux(r.id))localStorage.removeItem(localLearningKey(r.id.slice(6)))
     if(r.id.startsWith('h5p:')||/^archive:v1:[0-3]$/.test(r.id))localStorage.removeItem(localLearningKey(r.id))
   }
 }
 for(const r of after){
   if(aux(r.id))localStorage.setItem(localLearningKey(r.id.slice(6)),String(r.value))
   if(r.id.startsWith('h5p:')||/^archive:v1:[0-3]$/.test(r.id))localStorage.setItem(localLearningKey(r.id),JSON.stringify(r.value))
 }
}
async function apply(before:Row[],after:Row[]){
 assertAccount()
 validate(after)
 const localBefore=before.filter(r=>!aux(r.id))
 const localAfter=after.filter(r=>!aux(r.id))
 const stale=()=>Error('本机又有新记录，请刷新预览。两份原记录均保留。')
 if(!same(localSnapshot(),before.filter(r=>aux(r.id))))throw stale()
 await transaction<void>('plex-learning','records','readwrite',(s,end,fail)=>{
   const req=s.getAll(IDBKeyRange.bound(learningScope,learningScope+'\uffff'))
   req.onsuccess=()=>{
     try{
       const current=(req.result as Row[]).map(r=>({...r,id:r.id.slice(learningScope.length)})).filter(r=>eligible(r.id))
       if(!same(current,localBefore))return fail(stale())
       for(const r of localBefore)s.delete(learningKey(r.id))
       for(const r of localAfter)s.put({...r,id:learningKey(r.id)})
       end()
     }catch(e){fail(e as Error)}
   }
 })
 mirrorStorage(before,after)
}

export const syncNote=ref('')
export const syncEnabled=ref(false)
export const hasUndo=ref(false)
export const history=ref<Save[]>([])
export const dirtyCloud=ref(false)

export type Conflict={id:string;local?:Row;remote?:Row;use?:'local'|'remote'}
export type Plan={base:number;local:Row[];remote:Row[];merged:Row[];conflicts:Conflict[];from:number;pull:boolean}
export function combine(base:Row[],local:Row[],remote:Row[]){
 const ancestor=keys(base),here=keys(local),there=keys(remote)
 const merged:Row[]=[],conflicts:Conflict[]=[]
 for(const id of new Set([...ancestor.keys(),...here.keys(),...there.keys()])){
   const b=ancestor.get(id),l=here.get(id),r=there.get(id)
   const bv=val(b),lv=val(l),rv=val(r)
   if(lv!==rv&&lv!==bv&&rv!==bv){conflicts.push({id,local:l,remote:r});continue}
   const chosen=lv===bv?r:l
   if(chosen)merged.push(chosen)
 }
 return {merged,conflicts}
}
export async function refreshHistory(timeout=8500){
 assertAccount()
 const a=await request<{owner:number;history:Save[]}>('saves',undefined,'GET',timeout)
 if(a.owner!==owner)throw Error('存档账号不匹配。')
 history.value=a.history
 hasUndo.value=!!(await readState()).undo
 return a.history[0]?.revision||0
}
async function fetchRevision(revision:number,timeout=12000){
 const saved=await request<Revision>('saves?revision='+revision,undefined,'GET',timeout)
 validate(saved.records)
 return saved
}
export async function plan(revision?:number):Promise<Plan>{
 const local=await collect(true)
 const base=await refreshHistory()
 const state=await readState()
 const origin=revision??base
 const remote=revision===0?state.undo??[]:origin?(await fetchRevision(origin)).records:[]
 const previous=revision===undefined?state.base?.records||[]:[]
 const merged=combine(previous,local,remote)
 return {base,local,remote,...merged,from:origin,pull:revision!==undefined}
}
async function upload(base:number,records:Row[]){
 const saved=await request<Save>('saves',{owner,base,records},'PUT',20000)
 return {...saved,records}
}
export async function accept(p:Plan){
 assertAccount()
 if(p.conflicts.some(c=>!c.use))throw Error('请逐项选择要保留的版本。')
 const result=validate([...p.merged,...p.conflicts.flatMap(c=>c.use&&c[c.use]?[c[c.use]!]:[])])
 const current=await collect(true)
 if(!same(p.local,current))throw Error('预览后本机记录已改变，请重新预览。')
 const old=await readState()
 const revision=await upload(p.base,result)
 const changed=!same(result,current)
 const record:CloudState={base:revision,undo:changed?current:old.undo}
 // Apply only before the next reader mount, after the previous editors finish saving.
 if(changed)record.apply={original:current,next:result}
 await writeState(record)
 dirtyCloud.value=false
 hasUndo.value=!!record.undo
 syncNote.value='已同步第 '+revision.revision+' 版。'
 if(changed)location.reload()
}
export function consent(enabled:boolean){
 assertAccount()
 localStorage.setItem(syncKey,enabled?'yes':'no')
 syncEnabled.value=enabled
 syncNote.value=enabled?'自动同步已开启。后台遇到冲突会停止并提醒。':'自动同步已关闭，已有存档仍可按需合并。'
}
export async function hydrateClassroom(){
 if(typeof window==='undefined'||!owner||role()!=='student')return
 try{
   const state=await readState()
   syncEnabled.value=localStorage.getItem(syncKey)==='yes'
   hasUndo.value=!!state.undo
   if(state.apply){
     const pending=state.apply
     delete state.apply
     try{
       await apply(pending.original,pending.next)
       syncNote.value='学习记录已载入。'
     }catch(e){syncNote.value=message(e);delete state.base;dirtyCloud.value=true}
     await writeState(state)
     return
   }
   if(!syncEnabled.value||!navigator.onLine)return
   const latest=await refreshHistory(950)
   if(!latest||state.base?.revision===latest)return
   const cloud=await fetchRevision(latest,1100)
   const local=await collect()
   const {merged,conflicts}=combine(state.base?.records||[],local,cloud.records)
   if(conflicts.length){dirtyCloud.value=true;syncNote.value='有双端更改，请在云存档中选择要保留的版本。';return}
   if(!same(local,merged)){
     state.undo=local
     await writeState(state)
     await apply(local,merged)
   }
   await writeState({...state,base:cloud})
   syncNote.value='云端新记录已载入。'
 }catch(e){syncNote.value=message(e)}
}
let active=false
export async function background(){
 if(!syncEnabled.value||active||!navigator.onLine||dirtyCloud.value||document.hidden)return
 active=true
 try{
   const state=await readState()
   if(state.apply)return
   const latest=await refreshHistory()
   if(latest!==(state.base?.revision||0)){
     syncNote.value='另一台设备有更新，请预览合并。'
     dirtyCloud.value=true
     return
   }
   const rows=await collect()
   if(same(rows,state.base?.records||[]))return
   if(!syncEnabled.value)return
   const next=await upload(latest,rows)
   await writeState({...state,base:next})
   syncNote.value='已自动同步第 '+next.revision+' 版。'
 }catch(e){syncNote.value=message(e)}
 finally{active=false}
}
