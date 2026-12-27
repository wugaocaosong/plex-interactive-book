import {chapterOf,chapters,type Page,type PageRef,type Handbook} from './contract'
import {learningScope} from '../learning-scope'

type Manifest={pages:PageRef[],sourceCommit:string}
type Runtime={version:number,js:string,css:string}
export async function ticket(signal:AbortSignal){
  const id=/^user:(\d+):$/.exec(learningScope)?.[1]
  if(!id)throw new Error('请从登录页进入教材，再制作或导入手册。')
  const result=await fetch('/__plex/travel',{
    headers:{'X-Plex-Account':id},signal,cache:'no-store',redirect:'error',mode:'same-origin'
  })
  if(!result.ok || !result.headers.get('content-type')?.includes('application/json'))throw new Error('登录已变化或未开启授权服务，请在登录版教材中重试。')
  const {owner}=await result.json()
  if(typeof owner!=='string'||!/^[a-f0-9]{64}$/.test(owner))throw new Error('无法核对当前账号。')
  return owner
}

async function resource(path:string,signal:AbortSignal){
  const response=await fetch(path,{signal,cache:'no-store',redirect:'error',mode:'same-origin'})
  if(!response.ok)throw new Error('资源读取中断，请检查登录状态后重试。')
  return response
}
export async function contents(signal:AbortSignal):Promise<Manifest>{
  return (await resource('/book/manifest.json',signal)).json()
}
async function picture(path:string,signal:AbortSignal){
  if(!/^\/(?:upstream|genius|chapter12|assets\/lab)\/[a-z0-9/._-]+\.(?:jpg|jpeg|png|svg|webp|gif)$/i.test(path) || path.includes('..')) throw Error('插图不在本地教材目录中。')
  const file=await (await resource(path,signal)).blob()
  if(!file.type.startsWith('image/'))throw new Error('未读取到完整插图，请重试。')
  return new Promise<string>((resolve,reject)=>{
    const reader=new FileReader()
    reader.onerror=()=>reject(new Error('读取插图失败。'))
    reader.onload=()=>resolve(String(reader.result))
    reader.readAsDataURL(file)
  })
}

const allowed=new Set('h1 h2 h3 h4 p strong blockquote em figure img figcaption div ul li a code u pre ol span i b table thead tr th tbody td br details summary'.split(' '))
const classes=new Set('admonition josephus-book-diagram josephus-book-person monty-preview-doors monty-preview-door'.split(' '))

// Parse in a detached template. No live controls, links, IDs, arbitrary attributes
// or embedded network requests cross into the portable edition.
function prepare(page:Page,images:Set<string>,math:typeof import('katex').default){
  const template=document.createElement('template')
  template.innerHTML=page.html
  const root=template.content
  root.querySelectorAll('script,style,iframe,object,embed,link,template,form,.activity-invitation,button').forEach(e=>e.remove())
  root.querySelectorAll<HTMLElement>('.lab-editor').forEach(el=>{
    const pre=document.createElement('pre')
    pre.textContent=[el.dataset.codePrefix,el.querySelector('textarea')?.textContent].filter(Boolean).join('\n')
    const caption=document.createElement('p')
    caption.textContent='原书实验台 · 离线可阅读代码，请回到教材运行。'
    el.replaceWith(caption,pre)
  })
  root.querySelectorAll('.josephus-book-avatar').forEach((e,i)=>{
    const img=document.createElement('img')
    img.setAttribute('src','/assets/lab/josephus-person-'+(i+1)+'.png')
    e.replaceWith(img)
  })
  root.querySelectorAll('textarea').forEach(e=>{
    const pre=document.createElement('pre');pre.textContent=e.textContent;e.replaceWith(pre)
  })
  for(const el of root.querySelectorAll<HTMLElement>('*')){
    if(!allowed.has(el.localName) || el.namespaceURI!=='http://www.w3.org/1999/xhtml'){
      el.replaceWith(document.createTextNode(el.textContent||''))
      continue
    }
    const tex=el.dataset.tex,film=el.dataset.animation
    const src=el.getAttribute('src'),alt=el.getAttribute('alt')
    const keep=Array.from(el.classList).filter(c=>classes.has(c))
    for(const key of el.getAttributeNames())el.removeAttribute(key)
    if(keep.length)el.classList.add(...keep)
    if(el.localName==='img'){
      if(!src){el.remove();continue}
      images.add(src)
      el.dataset.picture=src;el.setAttribute('alt',alt||'');el.setAttribute('loading','lazy')
    }
    if(tex && tex.length<2500){
      const expr=tex.trim().replace(/^\\[([]/,'').replace(/\\[)\]]$/,'')
      try{el.innerHTML=math.renderToString(expr,{displayMode:el.localName==='div',output:'mathml',strict:'ignore',trust:false,maxExpand:250})}
      catch{el.textContent=expr}
    }
    if(el.localName==='figure' && film!==undefined && page.animations?.[Number(film)]?.length){
      el.dataset.film=film
      for(const frame of page.animations[Number(film)])images.add(frame.src)
    }
  }
  root.querySelectorAll('figure[data-film]').forEach(el=>{
    const img=document.createElement('img')
    const first=page.animations![Number(el.getAttribute('data-film'))][0]
    img.dataset.picture=first.src;img.alt=first.alt
    el.replaceChildren(img,document.createElement('figcaption'))
  })
  page.html=template.innerHTML
}

async function batched<T>(items:T[],action:(item:T)=>Promise<void>){
  let next=0
  await Promise.all(Array.from({length:6},async()=>{while(next<items.length)await action(items[next++])}))
}

export async function buildHandbook(selected:number[],signal:AbortSignal,progress:(s:string)=>void){
  const owner=await ticket(signal)
  const [manifest,engine,{default:math}]=await Promise.all([contents(signal),resource('/travel/runtime.json',signal),import('katex')])
  const runtime:Runtime=await engine.json()
  if(runtime.version!==1||!runtime.js||!runtime.css)throw new Error('教材版本已变化，请刷新后重试。')
  const refs=manifest.pages.filter(ref=>selected.includes(chapterOf(ref)))
  const pages=new Map<string,Page>(),sources=new Set<string>()
  let done=0
  await batched(refs,async ref=>{
    if(!/^[a-z0-9/_-]+$/i.test(ref.id))throw new Error('小节编号不合法。')
    const row:Page=await (await resource('/book/pages/'+ref.id+'.json',signal)).json()
    if(ref.id!==row.id || !row.html)throw new Error('未能读取所选正文，请刷新重试。')
    const page={...ref,html:row.html,animations:row.animations}
    prepare(page,sources,math)
    pages.set(ref.id,page)
    progress('整理正文　'+(++done)+' / '+refs.length)
  })
  const images:Record<string,string>={}
  done=0
  await batched(Array.from(sources),async src=>{
    images[src]=await picture(src,signal)
    progress('嵌入插图　'+(++done)+' / '+sources.size)
  })
  const book:Handbook={owner,images,sourceCommit:manifest.sourceCommit,
    chapters:chapters.filter(c=>selected.includes(c.chapter)).map(c=>({
      chapter:c.chapter,title:c.title,pages:refs.filter(p=>chapterOf(p)===c.chapter).map(p=>pages.get(p.id)!)
    }))
  }
  if(!book.chapters.length||book.chapters.some(c=>!c.pages.length))throw new Error('未找到指定章节，请刷新重试。')
  if(owner!==await ticket(signal))throw new Error('登录已变化，已停止生成。')
  const nonce=crypto.getRandomValues(new Uint8Array(18)).reduce((s,n)=>s+n.toString(16).padStart(2,'0'),'')
  const csp="default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'nonce-"+nonce+"'; base-uri 'none'; form-action 'none'; connect-src 'none'; object-src 'none'"
  return new Blob([
    '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="'+csp+'">',
    '<meta name="viewport" content="width=device-width,initial-scale=1"><title>PLEX · 离线研究手册</title><style>',
    runtime.css.replace(/<\/style/ig,'<\\/style'),
    '</style></head><body><div id="reader">请用现代浏览器打开手册并允许本地脚本。</div><script type="application/json" id="edition">',
    JSON.stringify(book).replace(/</g,'\\u003c'),
    '</script><script nonce="'+nonce+'">',
    runtime.js.replace(/<\/script/ig,'<\\/script'),
    '</script></body></html>'
  ],{type:'text/html;charset=utf-8'})
}
