import {build} from 'vite';
import vue from '@vitejs/plugin-vue';
import {cp,writeFile,readFile} from 'node:fs/promises';
import {bookIdentity} from './build-identity.mjs';
import {resolve} from 'node:path';
const root=resolve(import.meta.dirname,'..');
const dist=resolve(root,process.argv[2]||'web/.vitepress/dist');
// The signed-out gate must work without opening protected book assets.
const publicArt=new Map()
for(const file of ['brand/handbook-e/xiao-e.glb','brand/handbook-e/portrait.png','brand/handbook-e/cover.webp','space/pulian-voyage.webp']){
 const mime=file.endsWith('glb')?'model/gltf-binary':file.endsWith('png')?'image/png':'image/webp'
 publicArt.set('/'+file,'data:'+mime+';base64,'+(await readFile(resolve(root,'web/public',file))).toString('base64'))
}
const embedArt={name:'portal-art',enforce:'pre',transform(code,id){
 if(!/HandbookRobot\.vue$|pulian-space\.ts$|pulian-universe\.css/.test(id))return
 for(const [path,url] of publicArt)code=code.replaceAll(path,url)
 return code
}}
await build({mode:'portal',configFile:false,root:resolve(root,'gate'),base:'/gate/',plugins:[embedArt,vue()],build:{outDir:resolve(dist,'gate'),emptyOutDir:true,rollupOptions:{output:{chunkFileNames:'entry-[hash].js',entryFileNames:'entry-[hash].js',assetFileNames:'entry-[hash][extname]'}}}});
for(const name of ['poster','p11-stars','p11-archive','p11-mentor'])await cp(resolve(root,'assets/design/handbook',name+'.jpg'),resolve(dist,'gate',name+'.jpg'));
await (await import('./build-travel.mjs')).buildTravel(dist);
await writeFile(resolve(dist,'book-build.json'),JSON.stringify({...bookIdentity(root),builtAt:new Date().toISOString()}));