import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';import {join} from 'node:path';
import {clientIp} from '../scripts/book-session.mjs';
import {createStaticServer} from '../scripts/serve-dist.mjs';
test('local demo shorthand preserves password verification, identity and normal logins', async t=>{
 const old=process.env.PLEX_DEMO_ID;
 t.after(()=>{if(old===undefined)delete process.env.PLEX_DEMO_ID;else process.env.PLEX_DEMO_ID=old});
 const api=createServer(async(req,res)=>{
   let body='';for await(const chunk of req)body+=chunk;
   const {username,password}=JSON.parse(body);
   if(password!=='fixture')return res.writeHead(401).end(JSON.stringify({code:40101}));
   res.end(JSON.stringify({code:0,data:{username,id:7,role:'student',access_token:'fixture',refresh_token:'fixture'}}));
 });
 await new Promise(done=>api.listen(0,'127.0.0.1',done));
 const server=createStaticServer(tmpdir(),'http://127.0.0.1:'+api.address().port);
 await new Promise(done=>server.listen(0,'127.0.0.1',done));
 t.after(()=>Promise.all([api,server].map(s=>new Promise(done=>s.close(done)))));
 const post=(username,password='fixture',action='login')=>fetch('http://127.0.0.1:'+server.address().port+'/__plex/'+action,{
   method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username,password})});
 delete process.env.PLEX_DEMO_ID;
 assert.equal((await (await post('plex')).json()).user.username,'plex');
 process.env.PLEX_DEMO_ID='7';
 assert.equal((await (await post(' PLEX ')).json()).user.username,'GeniusPilot');
 assert.equal((await (await post('reader')).json()).user.username,'reader');
 assert.equal((await post('plex','wrong')).status,401);
 assert.equal((await post('plex','fixture','register')).status,409);
 process.env.PLEX_DEMO_ID='8';
 const refused=await post('plex');
 assert.equal(refused.status,403);
 assert.equal(refused.headers.get('set-cookie'),null);
});
test('book gateway protects chapter files, isolates sessions and revokes logout', async()=>{
 const root=await mkdtemp(join(tmpdir(),'plex-session-'));await mkdir(join(root,'book'));await mkdir(join(root,'gate'));await writeFile(join(root,'book','page.json'),'{"book":1}');await writeFile(join(root,'gate','index.html'),'<head></head>login');
 const api=createServer((req,res)=>{res.setHeader('Content-Type','application/json');const user={id:7,role:'student',username:'reader'};if(req.url.endsWith('login'))res.end(JSON.stringify({code:0,data:{...user,access_token:'fixture',refresh_token:'refresh'}}));else res.end(JSON.stringify({code:0,data:user}));});
 await new Promise(done=>api.listen(0,'127.0.0.1',done));const server=createStaticServer(root,'http://127.0.0.1:'+api.address().port);
 await new Promise(done=>server.listen(0,'127.0.0.1',done));const origin='http://127.0.0.1:'+server.address().port;
 try{assert.equal((await fetch(origin+'/book/page.json')).status,401);
 const auth=await fetch(origin+'/__plex/login',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});assert.equal(auth.status,200);assert.match(auth.headers.get('set-cookie'),/HttpOnly/);const cookie=auth.headers.get('set-cookie').split(';')[0];
 assert.equal((await fetch(origin+'/book/page.json',{headers:{cookie}})).status,200);
 assert.equal((await fetch(origin+'/manage',{headers:{cookie}})).status,403);
 assert.equal((await fetch(origin+'/api/v1/users/me',{headers:{cookie,'X-Plex-Account':'99'}})).status,401);
 assert.equal((await fetch(origin+'/__plex/logout',{method:'POST',headers:{cookie}})).status,200);assert.equal((await fetch(origin+'/book/page.json',{headers:{cookie}})).status,401);
 }finally{await Promise.all([new Promise(r=>server.close(r)),new Promise(r=>api.close(r))]);await rm(root,{recursive:true,force:true});}
});

test('Genius rate limits use only validated addresses from a trusted local proxy',t=>{
 const old=process.env.PLEX_TRUST_LOCAL_PROXY;
 t.after(()=>{if(old===undefined)delete process.env.PLEX_TRUST_LOCAL_PROXY;else process.env.PLEX_TRUST_LOCAL_PROXY=old});
 const req=(remoteAddress,ip)=>({socket:{remoteAddress},headers:{'x-real-ip':ip}});
 delete process.env.PLEX_TRUST_LOCAL_PROXY;
 assert.equal(clientIp(req('127.0.0.1','192.0.2.1')),'127.0.0.1');
 process.env.PLEX_TRUST_LOCAL_PROXY='1';
 assert.equal(clientIp(req('127.0.0.1','192.0.2.1')),'192.0.2.1');
 assert.equal(clientIp(req('127.0.0.1','2001:db8::3')),'2001:db8::3');
 assert.equal(clientIp(req('127.0.0.1','invalid')),'127.0.0.1');
 assert.equal(clientIp(req('192.0.2.3','192.0.2.1')),'192.0.2.3');
});
