import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';import {join} from 'node:path';
import {createStaticServer} from '../scripts/serve-dist.mjs';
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
