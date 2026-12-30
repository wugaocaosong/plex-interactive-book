// Only query active sessions. The browser cannot supply a subject, account or database key.
const cut=(s,n=2400)=>typeof s==='string'?s.trim().slice(0,n):''
const time=value=>typeof value==='string'&&!/(Z|[+-]\d\d:\d\d)$/.test(value)?value+'Z':value
async function get(worker,token,path){
  const response=await worker(path,{headers:{authorization:'Bearer '+token}})
  if(!response.ok)throw Error('source unavailable')
  return response.json()
}

export async function growth(s,workers){
  const result={pid:s.pid,owner:s.profile.id,book:[],plex:[],link:[],omnia:[],errors:[]}
  async function collect(sites,fn){
    try{await fn()}catch{result.errors.push(...sites)}
  }
  await Promise.all([
    collect(['book','plex'],async()=>{
      const rows=await get(workers.plex,s.plex.token,'/_local/growth')
      if(rows.owner!==s.profile.id)throw Error('account changed')
      result.book=rows.book
      result.plex=rows.plex
    }),
    s.link && collect(['link'],async()=>{
      const [history,journals]=await Promise.allSettled(['/api/classroom/sessions','/api/journals']
        .map(path=>get(workers.link,s.link.token,path)))
      if(history.status==='fulfilled'){
        for(const room of history.value.items){
          if(room.state!=='ended')continue
          const seconds=Math.max(0,Math.round(room.elapsed||0))
          result.link.push({id:'class-'+room.session_id,title:cut(room.topic,120)||'模拟课堂',
            at:time(room.created_at),kind:'课堂训练',body:[cut(room.subject,40),Math.floor(seconds/60)+' 分 '+seconds%60+' 秒',room.report?'课堂报告已生成':'已结束'].filter(Boolean).join(' · ')})
        }
      }
      if(journals.status==='fulfilled'){
        for(const row of journals.value.items)result.link.push({id:'journal-'+row.id,kind:'训练日志',
          at:time(row.created_at),title:cut(row.body,36),body:cut(row.body)})
      }
      if(history.status==='rejected'||journals.status==='rejected')throw Error('incomplete')
    }),
    s.omnia && collect(['omnia'],async()=>{
      const {status,result:profile}=await workers.omnia.call('/api/account',{},s.omnia.token)
      if(status!==200||profile.name!==s.omnia.account)throw Error('account changed')
      const state=profile.state||{}
      for(const group of ['reports','entries']){
        const report=group==='reports'
        if(!Array.isArray(state[group]))continue
        for(const r of state[group].slice(0,120)){
          if(!r||!Number.isFinite(r.created)||!cut(r.title))continue
          const body=(report?[r.goal,r.method,r.evidence,r.conclusion]:[r.observation,r.note]).map(x=>cut(x,800)).filter(Boolean).join('\n')
          if(body)result.omnia.push({id:group+'-'+(cut(r.uid,90)||r.created),at:r.created,
            title:cut(r.title,90),body,kind:report?'探究报告':r.source==='lab'?'实验观察':'观察笔记'})
        }
      }
    })
  ])
  return result
}
