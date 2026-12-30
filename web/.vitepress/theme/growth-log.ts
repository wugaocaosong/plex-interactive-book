import { allLearning } from './learning-store'
import { learningScope } from './learning-scope'
import { digest } from './fieldbook/archive'
import { missions } from './voyage/catalog'
import { chapterLearning } from './chapter-learning'
import { correctQuizAnswer, validQuizAnswer } from './chapter-quiz-model'
import atlas from './reader-atlas.json'

export const sites=['book','omnia','plex','link'] as const
export type Site=typeof sites[number]
export type Work={id:string;title:string;kind:string;at:number;body:string;section?:string;outcome?:boolean}
export type Shelf=Record<Site,Work[]>
type EventRow={id:string;section:string;target:string;kind:string;at:string}
type ResponseData={pid:string;owner:number;errors:Site[];book:EventRow[]}&Record<Exclude<Site,'book'>,Work[]>
export const empty=():Shelf=>({book:[],plex:[],link:[],omnia:[]})
const titles=new Map(atlas.flatMap(c=>c.sections.map(s=>[s.id,s.title] as const)))
const date=(n:string|number)=>typeof n==='number'?n:Date.parse(n)
const text=(n:unknown)=>typeof n==='string'?n.slice(0,2200):''
function section(id?:string){
  return id&&/^[a-zA-Z0-9_-]+(\/[a-zA-Z0-9_-]+)*$/.test(id)?id:undefined
}
async function localBook(){
  const records=await allLearning()
  const result:Work[]=[]
  for(const r of digest(records)){
    const chapter=missions[r.chapter]
    if(!chapter||['观察','提示','尝试','第一次操作','当前操作'].includes(r.kind))continue
    result.push({id:'work-'+r.chapter+'-'+r.at+'-'+r.kind,kind:r.kind,at:r.at,
      title:chapter.title,body:text(r.body)+(r.code?'\n'+text(r.code):''),section:section(r.section)||chapter.section})
  }
  for(const {id,value,updatedAt} of records){
    const at=Date.parse(updatedAt)
    if(id.startsWith('chapter-quiz:v2:')){
      const chapter=chapterLearning.find(c=>id==='chapter-quiz:v2:'+c.id)
      const answers=(value as {responses?:{id:string;submitted:boolean;value:unknown}[]})?.responses
      if(!chapter||!Array.isArray(answers))continue
      let count=0,right=0
      for(const q of chapter.questions){
        const a=answers.find(row=>row?.id===q.id)
        if(a?.submitted&&validQuizAnswer(q,a.value)){count++;if(correctQuizAnswer(q,a.value))right++}
      }
      if(count)result.push({id,at,title:chapter.title,kind:'章节测验',section:section(chapter.end),body:'已作答 '+count+' 题，答对 '+right+' 题'})
    }else if(id.startsWith('attempt:')){
      const tests=(value as {results?:{passed:boolean}[]})?.results
      if(Array.isArray(tests)&&tests.length)result.push({id,at,title:'教材编程练习',kind:'代码自测',
        body:'通过 '+tests.filter(t=>t?.passed).length+' / '+tests.length+' 项测试'})
    }
  }
  return result
}
export async function readGrowth(pid:string,signal:AbortSignal){
  if(pid.startsWith('book-')){
    const id=Number(pid.slice(5))
    if(!Number.isInteger(id)||id<1||learningScope!=='user:'+id+':')throw Error('请重新登录书库')
    // The protected gateway verifies the document's account against its live cookie.
    const check=await fetch('/__plex/travel',{signal,cache:'no-store',headers:{'X-Plex-Account':String(id)}})
    if(!check.ok)throw Error('账号已切换或过期，请刷新星图')
    const shelf=empty()
    shelf.book=(await localBook()).filter(r=>Number.isFinite(r.at)).sort((a,b)=>b.at-a.at)
    return {shelf,errors:[] as Site[],localError:false}
  }
  const token=JSON.parse(sessionStorage.getItem('plex-session')||'{}').access_token
  if(!token?.startsWith('pid.'))throw Error('请重新登录 PID')
  const response=await fetch('/__pid/growth',{signal,headers:{Authorization:'Bearer '+token},cache:'no-store'})
  if(!response.ok)throw Error(response.status===401?'登录已过期，请重新登录':'学习记录暂时无法载入')
  const data:ResponseData=await response.json()
  if(data.pid!==pid||learningScope!=='user:'+data.owner+':')throw Error('账号已切换，请刷新星图')
  const shelf=empty()
  for(const row of data.book){
    const kind=({complete:'完成实验',correct:'回答正确',incorrect:'需要复习'} as Record<string,string>)[row.kind]
    if(kind)shelf.book.push({id:row.id,at:date(row.at),kind,title:titles.get(row.section)||row.target||'书库互动',
      body:row.target||kind,section:section(row.section)})
  }
  let localError=false
  try{shelf.book.push(...await localBook())}catch{localError=true}
  for(const site of sites){
    if(site!=='book')shelf[site]=data[site].map(r=>({...r,at:date(r.at)}))
    const unique=new Map<string,Work>()
    for(const row of shelf[site]){
      if(!Number.isFinite(new Date(row.at).getTime())||!row.title)continue
      unique.set(row.id,row)
    }
    shelf[site]=[...unique.values()].sort((a,b)=>b.at-a.at)
  }
  return {shelf,errors:data.errors,localError}
}
