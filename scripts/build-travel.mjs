// Build a self-contained reader, sharing the live chapter experiments without importing
// the online session, chat, analytics or storage modules. No textbook data in this file.
import {resolve} from 'node:path'
import {mkdir,writeFile} from 'node:fs/promises'
import {build} from 'vite'
import vue from '@vitejs/plugin-vue'

export async function buildTravel(dist) {
  const root=resolve(import.meta.dirname,'..')
  const {output}=await build({
    root,configFile:false,publicDir:false,logLevel:'warn',plugins:[vue()],
    define:{'process.env.NODE_ENV':JSON.stringify('production')},
    build:{
      target:'es2022',write:false,cssCodeSplit:false,assetsInlineLimit:12*1024*1024,
      rollupOptions:{
        input:resolve(root,'web/.vitepress/theme/travel/reader.ts'),
        output:{format:'iife',inlineDynamicImports:true}
      }
    }
  })
  const js=output.find(asset=>asset.type==='chunk' && asset.isEntry)?.code
  const css=output.find(asset=>asset.fileName.endsWith('.css'))?.source
  if(!js || !css || output.length!==2 || /url\(\s*["']?(?:https?:|\/|\.\.)/i.test(css))
    throw new Error('离线研究手册存在未内嵌的运行资源。')
  await mkdir(resolve(dist,'travel'),{recursive:true})
  await writeFile(resolve(dist,'travel/runtime.json'),JSON.stringify({version:1,js,css}))
}
