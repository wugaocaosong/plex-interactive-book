import type {BookReply} from './ebook-chat'
export type Profile={custom:boolean;url:string;model:string;key:string;voice:string;speed:number;read?:boolean}
export async function personalChat(p:Profile,body:any,signal:AbortSignal,delta:(s:string)=>void):Promise<BookReply>{
 const url=new URL(p.url.trim())
 if(url.username||url.password||url.search||url.hash||!(url.protocol==='https:'||url.protocol==='http:'&&['127.0.0.1','localhost','[::1]'].includes(url.hostname)))throw Error('请使用 HTTPS 地址或本机地址')
 if(!p.model.trim())throw Error('请填写模型名称')
 if(!url.pathname.endsWith('/chat/completions'))url.pathname=url.pathname.replace(/\/$/,'')+'/chat/completions'
 const r=body.reading_context,c=body.code_context
 const text=body.message+(r?'\n'+r.text+'\n'+r.latex:'')+(c?'\n'+JSON.stringify(c):'')
 const content=r?.image?[{type:'text',text},{type:'image_url',image_url:{url:r.image}}]:text
 const res=await fetch(url,{method:'POST',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',headers:{'Content-Type':'application/json',...(p.key?{Authorization:'Bearer '+p.key.trim()}:{})},body:JSON.stringify({model:p.model.trim(),stream:true,messages:[...body.history,{role:'user',content}]}),signal:AbortSignal.any([signal,AbortSignal.timeout(90000)])})
 if(!res.ok||!res.body)throw Error('自定义接口返回 '+res.status+'，请检查地址、权限和模型')
 const reader=res.body.pipeThrough(new TextDecoderStream()).getReader()
 let buffer='',reply='',finished=false
 try{while(!finished){
  const part=await reader.read()
  buffer+=(part.value||'')+(part.done?'\n':'')
  const lines=buffer.split('\n');buffer=lines.pop()!
  for(const line of lines){
   if(!line.startsWith('data:'))continue
   const data=line.slice(5).trim()
   if(data==='[DONE]'){finished=true;break}
   if(!data)continue
   const event=JSON.parse(data)
   if(event.error)throw Error('模型未完成回复')
   const choice=event.choices?.[0],chunk=choice?.delta?.content
   if(typeof chunk==='string'){reply+=chunk;delta(chunk)}
   if(choice?.finish_reason)finished=true
  }
  if(part.done)break
 }}finally{await reader.cancel().catch(()=>{})}
 if(!finished||!reply.trim())throw Error('请检查接口是否支持 OpenAI 兼容流式输出')
 return {reply,source:'personal'}
}
export async function loadPicture(file:File,local:boolean){
 if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>10*1024*1024)throw Error('请选取 10 MB 以内的 JPG、PNG 或 WebP')
 const img=await createImageBitmap(file)
 const canvas=document.createElement('canvas'),k=Math.min(1,1600/Math.max(img.width,img.height))
 canvas.width=img.width*k;canvas.height=img.height*k
 const ctx=canvas.getContext('2d')!
 ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);img.close()
 const image=canvas.toDataURL('image/jpeg',.85)
 let text=''
 if(local){
  const {createWorker}=await import('tesseract.js')
  const path=location.origin+'/ocr'
  const worker=await createWorker(['chi_sim','eng'],1,{workerPath:path+'/worker.min.js',langPath:path,corePath:path+'/tesseract-core-lstm.wasm.js',workerBlobURL:false})
  try{text=(await worker.recognize(canvas)).data.text.trim().slice(0,1700)}finally{await worker.terminate()}
 }
 return {image,text}
}