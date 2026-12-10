import { defineConfig } from 'vitepress'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
const gateBuilder = fileURLToPath(new URL('../../scripts/build-gate.mjs', import.meta.url))
const apiTarget = process.env.PLEX_API_TARGET ?? 'http://127.0.0.1:5100'
const proxy = apiTarget && apiTarget !== 'off' ? {'/api': {target:apiTarget,changeOrigin:true}} : undefined
export default defineConfig({
  title: '星轨编程 · PLEX',
  description: 'Python 与算法的探索之旅，一本可以动手探索的数字教材。',
  lang: 'zh-CN', cleanUrls: true, lastUpdated: false,
  srcExclude: ['public/**'],
  head: [['meta', { name: 'theme-color', content: '#131315' }], ['link', {rel:'icon',type:'image/svg+xml',href:'/favicon.svg'}]],
  vite: { cacheDir: process.env.PLEX_VITE_CACHE_DIR ?? '.vitepress/cache/vite', server: { proxy, fs: { allow: ['..'] }, watch: { ignored: ['**/.vitepress/dist/**'] } }, preview:{proxy}, optimizeDeps: process.env.PLEX_SKIP_OPTIMIZE === '1' ? { disabled: true } : { include: ['@huggingface/transformers', '@orama/orama'], exclude: ['h5p-standalone'] } },
  buildEnd(site) {
    execFileSync(process.execPath, [gateBuilder, site.outDir], {stdio:'inherit'})
  },
  ignoreDeadLinks: false
})
