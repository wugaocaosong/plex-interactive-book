import {plex} from './plex-client';
export interface BookReply {session_id?:string;reply:string;source?:string;code_context_version?:string;code_context_used?:boolean;reading_context_version?:string;reading_text_used?:boolean;reading_image_used?:boolean}
export async function bookChat(body:Record<string,unknown>,signal:AbortSignal,onStage:(s:string)=>void,onDelta:(s:string)=>void=()=>{}):Promise<BookReply>{
 if(body.code_context || !(window as any).__PLEX_BOOK_SESSION__)return plex<BookReply>('/student/messenger/chat',body,'POST',signal);
 const res=await fetch('/api/v1/student/messenger/chat/stream',{method:'POST',headers:{'Content-Type':'application/json','X-Plex-Account':String(JSON.parse(sessionStorage.getItem('plex-account')||'{}').id)},body:JSON.stringify(body),signal:AbortSignal.any([signal,AbortSignal.timeout(90000)])});
 if(res.status===504)throw Error('答疑网关超时（504）')
 if(!res.ok||!res.body){const err=await res.json().catch(()=>null);throw Error(err?.message||'答疑连接失败（'+res.status+'）');}
 const reader=res.body.getReader();const decoder=new TextDecoder();let buffer='';
 try{for(;;){const part=await reader.read();if(part.done)break;buffer+=decoder.decode(part.value,{stream:true}).replace(/\r/g,'');
 let split;while((split=buffer.indexOf('\n\n'))>=0){const frame=buffer.slice(0,split);buffer=buffer.slice(split+2);const line=frame.split('\n').find(l=>l.startsWith('data:'));if(!line)continue;
 const event=JSON.parse(line.slice(5));if(event.type==='error')throw Error(event.message||'答疑中断');if(event.type==='stage')onStage(event.label);if(event.type==='delta'&&event.text){
  signal.throwIfAborted()
  onDelta(event.text)
  // The local gateway can batch all reviewed chunks in a single network frame.
  await new Promise(resolve=>setTimeout(resolve,42))
 }if(event.type==='done')return event as BookReply;}}
 throw Error('连接提前结束，请重试');
 }finally{await reader.cancel().catch(()=>{});}
}