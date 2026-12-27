import { isIP } from 'node:net';
import { randomBytes } from 'node:crypto';

const cookieName = 'plex_book_session';
const lifetime = 8 * 60 * 60 * 1000;
const sessions = new Map();

function cookie(request, value, age) {
  const secure = request.socket.encrypted || process.env.PLEX_COOKIE_SECURE === '1';
  return cookieName + '=' + value + '; HttpOnly; SameSite=Lax; Path=/; Max-Age=' + age + (secure ? '; Secure' : '');
}
export function getSession(request) {
  const id = (request.headers.cookie || '').split(/;\s*/).find(s => s.startsWith(cookieName+'='))?.slice(cookieName.length+1);
  const session = sessions.get(id);
  if (session && session.until > Date.now()) return session;
  if (id) sessions.delete(id);
}
// Trust a single address only on the dedicated, loopback-only Nginx listener.
export function clientIp(request) {
  const peer = request.socket.remoteAddress;
  const forwarded = request.headers['x-real-ip'];
  if (process.env.PLEX_TRUST_LOCAL_PROXY === '1' && peer === '127.0.0.1'
      && typeof forwarded === 'string' && isIP(forwarded)) return forwarded;
  return peer;
}
async function upstream(target, path, { body, token, address } = {}) {
  if (!target) throw Error('PLEX 账号服务未配置');
  const result = await fetch(new URL('/api/v1'+path, target), {
    method: body === undefined ? 'GET' : 'POST',
    headers: { 'Content-Type':'application/json', ...(address ? {'X-Forwarded-For':address} : {}), ...(token ? {Authorization:'Bearer '+token} : {}) },
    body: body === undefined ? undefined : JSON.stringify(body), signal:AbortSignal.timeout(8000),
  });
  const value = await result.json();
  if (!result.ok || value.code !== 0) throw Object.assign(Error(value.message || '账号服务不可用'), {status:result.status});
  return value.data;
}
export async function authorize(session, target, force=false) {
  if (!force && session.checked > Date.now()-15000) return;
  session.pending ??= (async () => {
    try { await upstream(target,'/users/me',{token:session.access}); }
    catch (error) {
      if (error.status !== 401) throw error;
      const next = await upstream(target,'/auth/refresh',{token:session.refresh,body:{}});
      session.access = next.access_token;
      await upstream(target,'/users/me',{token:session.access});
    }
    session.checked=Date.now();
  })().finally(()=>{session.pending=undefined;});
  try { await session.pending; } catch(error) { if(error.status===401) sessions.delete(session.id); throw error; }
}
export async function sessionAction(request,response,target,path,session) {
  const send=(status,body,headers={})=>response.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',...headers}).end(JSON.stringify(body));
  if(request.method!=='POST') return send(405,{message:'需要 POST 请求'});
  if(request.headers.origin && !['http://'+request.headers.host,'https://'+request.headers.host].includes(request.headers.origin)) return send(403,{message:'来源不匹配'});
  try {
    if(path==='/__plex/logout') {
      if(session) {
        sessions.delete(session.id);
        await upstream(target,'/auth/logout',{token:session.access,body:{refresh_token:session.refresh}}).catch(()=>{});
      }
      return send(200,{ok:true},{'Set-Cookie':cookie(request,'',0)});
    }
    if(!['/__plex/login','/__plex/register'].includes(path)) return send(404,{message:'入口不存在'});
    if(!request.headers['content-type']?.startsWith('application/json')) return send(415,{message:'需要 JSON 表单'});
    request.setEncoding('utf8');
    let data='';for await(const chunk of request){data+=chunk;if(Buffer.byteLength(data)>8192)return send(413,{message:'表单过长'});}
    let form;try{form=JSON.parse(data);}catch{return send(400,{message:'表单格式错误'});}
    // The local presentation uses a short login while the original identity owns the notes and reports.
    const demoAlias = process.env.PLEX_TRUST_LOCAL_PROXY !== '1' && process.env.PLEX_DEMO_ID && target?.hostname === '127.0.0.1'
      && request.socket.remoteAddress === '127.0.0.1'
      && typeof form?.username === 'string' && form.username.trim().toLowerCase() === 'plex';
    if (demoAlias) {
      if (path !== '/__plex/login') return send(409,{message:'此名称已用于本机演示，请换一个用户名'});
      form.username='GeniusPilot';
    }
    const value=await upstream(target,path.endsWith('register')?'/auth/register':'/auth/login',{body:form,address:clientIp(request)});
    const user={id:value.id,username:value.username,real_name:value.real_name,role:value.role?.name||value.role};
    if (demoAlias && (String(user.id)!==process.env.PLEX_DEMO_ID || user.username!=='GeniusPilot' || user.role!=='student'))
      return send(403,{message:'本机演示账号配置不匹配'});
    if(!value.access_token||!value.refresh_token||!user.id)throw Error('账号服务未返回有效会话');
    for(const [id,entry] of sessions) if(entry.until<=Date.now())sessions.delete(id);
    if(session)sessions.delete(session.id);
    const id=randomBytes(32).toString('base64url');
    sessions.set(id,{id,user,access:value.access_token,refresh:value.refresh_token,checked:Date.now(),until:Date.now()+lifetime});
    return send(200,{user},{'Set-Cookie':cookie(request,id,lifetime/1000)});
  }catch(error){return send(error.status>=400&&error.status<500?error.status:503,{message:error.status>=400&&error.status<500?error.message:'暂时无法连接 PLEX 账号服务，请稍后重试。'});}
}
