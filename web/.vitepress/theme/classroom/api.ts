import type {Design} from '../creator/engine'
import { learningScope } from '../learning-scope'
import type { LearningRecord } from '../learning-store'
import type { Ref } from 'vue'

export const owner = Number(/^user:(\d+):$/.exec(learningScope)?.[1]) || 0
export const role = () => {
  try { return JSON.parse(sessionStorage.getItem('plex-account') || '{}').role } catch { return '' }
}
export class LiveError extends Error {
  constructor(public status:number,message:string){super(message)}
}
export async function request<T>(path:string,body?:unknown,method=body===undefined?'GET':'POST',timeout=8500):Promise<T>{
  let res:Response
  try {
    res=await fetch('/api/v1/ebook/'+path,{
      method,cache:'no-store',signal:AbortSignal.timeout(timeout),
      headers:{...(owner?{'x-plex-account':String(owner)}:{}),...(body===undefined?{}:{'Content-Type':'application/json'})},
      body:body===undefined?undefined:JSON.stringify(body)
    })
  }catch{throw new LiveError(0,'暂时无法连接教材服务，已保留本机记录。')}
  const data=await res.json().catch(()=>null)
  if(!res.ok||!data||data.code!==0)throw new LiveError(res.status,data?.message||(res.status===401?'登录状态已变化，请重新登录。':'教材服务没有响应，请稍后重试。'))
  return data.data as T
}
export type Poll={id:string;question:string;options:string[];votes:number;mine:number|null;published:boolean;totals?:number[];baseline?:number[]}
export type Share={id:string;title:string;steps:string[];name?:string;design?:Design}
export type Pair={key:string;revision:number;index:number;size:number;pending:string[];dock:string[];out:string[];moves:string[];attempts:number}
export type Diagnosis={chapter:number;reason:string;learners:number;occurrences:number;repeated:number;evidence:{name:string;section:string;at:string}[]}
export type Advice={source:'model'|'local';focus:Diagnosis;advice:string}
export type Room={
  code:string;class_id:number;seats:number;version:number;
  page?:string;page_id?:string;mode:'follow'|'explore';pause:boolean;expires:string;
  poll?:Poll;mine?:Share;featured?:Share;shares?:Share[];
  paired:boolean;groups?:{index:number;size:number;out:string[];attempts:number}[];pair?:Pair;reports?:Diagnosis[];
  ended?:boolean
}

export function message(e:unknown){return e instanceof Error ? e.message : '课堂连接中断，请稍后再试。'}

export function followRoom(room: Ref<Room | undefined>,error: Ref<string>,onState:(x:Room)=>Promise<void>|void,finish:()=>void){
  let poll=0,token=0
  async function refresh(code:string) {
    const n=++token
    try{
      const next=await request<Room>('rooms/'+code)
      if(n!==token)return
      error.value=''
      room.value=next
      await onState(next)
    }catch(e){
      if(n!==token)return
      error.value=message(e)
      if(e instanceof LiveError&&[401,403,404].includes(e.status)){finish();return}
    }
    if(n===token) poll=window.setTimeout(()=>refresh(code),document.hidden?9000:2100)
  }
  function stop(){++token;clearTimeout(poll)}
  function start(code:string){stop();void refresh(code)}
  return {start,stop}
}

export type Save={revision:number;saved:string;size:number;count:number}
export type Revision=Save & {records:LearningRecord[]}
