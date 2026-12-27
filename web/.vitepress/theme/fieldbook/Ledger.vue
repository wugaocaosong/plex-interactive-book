<script setup lang="ts">
import {computed,ref,shallowRef,onMounted} from 'vue'
import {allLearning,download} from '../learning-store'
import {flushLearning} from '../learning-flush'
import {missions} from '../voyage/catalog'
import RoughMark from '../RoughMark.vue'
import {scene,record,notice} from './hub'
import {scratch} from './scratch'
import {digest,type Item} from './archive'
const emit=defineEmits<{jump:[id:number]}>()
const rows=shallowRef<Item[]>([]),chapter=ref(scene.value.chapter),kind=ref('全部'),essay=scratch('entry',()=>String(chapter.value)),ready=ref(false)
const book=ref<HTMLElement>()
const subset=computed(()=>rows.value.filter(r=>chapter.value<0||r.chapter===chapter.value))
const kinds=computed(()=>Array.from(new Set(subset.value.map(r=>r.kind))))
const filtered=computed(()=>subset.value.filter(r=>kind.value==='全部'||r.kind===kind.value))
const recent=computed(()=>subset.value.filter(r=>r.kind==='实验记录'))
const active=computed(()=>chapter.value<0?'全书':missions[chapter.value].title)
const date=(t:number)=>new Date(t).toLocaleString('zh-CN',{hour12:false})
async function load(){
 try{await flushLearning();rows.value=digest(await allLearning())}catch{notice.value='未能读取完整记录。请检查本机存储。'}finally{ready.value=true}
}
onMounted(load)
async function save(){
 await record('研究总结',essay.value.trim(),undefined,chapter.value,missions[chapter.value].section)
 essay.value='';kind.value='全部';await load()
}
function output(print:boolean){
 if(!book.value)return
 const copy=book.value.cloneNode(true) as HTMLElement
 copy.querySelectorAll('button').forEach(b=>b.remove())
 const html='<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data:"><title>PLEX 研究档案</title><style>body{margin:32px auto;max-width:860px;padding:0 24px;color:#142f53;font:16px/1.75 system-ui}section{border-top:1px solid #aba08c;padding:14px 0;break-inside:avoid}time,small{color:#7b582b}p,pre{white-space:pre-wrap;overflow-wrap:anywhere}pre{background:#edf3f7;padding:1em}svg{width:100%;max-height:400px;print-color-adjust:exact}@page{size:A4;margin:16mm}</style>'+copy.outerHTML+'</html>'
 if(!print){download('PLEX-'+active.value+'-研究档案.html',html,'text/html;charset=utf-8');return}
 const w=window.open('','_blank')
 if(!w){notice.value='请允许弹出打印窗口，或先下载作品集再打印。';return}
 w.opener=null
 w.document.write(html)
 w.document.close()
 w.focus()
 w.print()
}
</script>
<template>
<div class="fd-row">
<select v-model.number="chapter" aria-label="按章筛选" @change="kind='全部'"><option :value="-1">全部章节</option><option v-for="m in missions" :value="m.id">{{m.folio}} · {{m.title}}</option></select>
<select v-model="kind" aria-label="记录种类"><option>全部</option><option v-for="k in kinds">{{k}}</option></select>
<button :disabled="!filtered.length" class="fd-main" @click="output(false)">下载作品集</button><button :disabled="!filtered.length" @click="output(true)">打印 / 存为 PDF</button>
<button v-if="chapter>=0" @click="emit('jump',chapter)">回到实验 ↗</button>
</div>
<small>导出可能包含私人笔记和对话，分享前请检查。</small>
<div class="recording" v-if="chapter>=0"><textarea v-model="essay" maxlength="1400" placeholder="最初怎么想？哪次观察改变了你的判断？还要如何验证？"/><button :disabled="!essay.trim()" @click="save">保存研究总结</button></div>
<article ref="book" class="archive">
<h2>PLEX　/　{{active}}</h2>
<p>{{kind}} · {{filtered.length}} 条记录</p>
<p v-if="chapter>=0&&recent.length>=2&&kind==='全部'">首次记录　{{recent.at(-1)?.body}}<br>最近记录　{{recent[0].body}}</p>
<section v-for="(row,i) in filtered" :key="i">
<small>{{missions[row.chapter].folio}}　/　{{row.kind}}　<time>{{date(row.at)}}</time></small>
<p>{{row.body}}</p><pre v-if="row.code">{{row.code}}</pre>
<svg v-if="row.board" :viewBox="'0 0 '+row.board.width+' '+row.board.height" :style="{backgroundColor:row.board.background}" role="img" :aria-label="row.body">
<g v-for="m in row.board.marks" :transform="'translate('+(m.dx||0)+' '+(m.dy||0)+')'">
<RoughMark v-if="m.kind==='shape'" :mark="m"/>
<polyline v-if="m.kind==='stroke'" :points="m.points?.map(p=>p.join(',')).join(' ')" :stroke="m.color" :stroke-width="m.strokeWidth||5" fill="none" stroke-linecap="round"/>
<text v-if="m.kind==='text'" :x="m.x" :y="m.y" :fill="m.color" :font-size="m.fontSize||28"><tspan v-for="(line,i) in m.text?.split('\n')" :x="m.x" :dy="i?(m.fontSize||28)*1.35:0">{{line}}</tspan></text>
<image v-if="m.kind==='image'&&m.src?.startsWith('data:image/')" :href="m.src" :x="m.x" :y="m.y" :width="m.width" :height="m.height"/>
<g v-if="m.kind==='scene'&&m.scene"><g v-for="j in [0,1,2]"><rect :x="90+300*j" y="160" width="220" height="230" fill="#1b3450" stroke="#bfa262"/><text :x="130+300*j" y="260" fill="white" font-size="24">{{j+1}} 号 · {{m.scene.step===3&&m.scene.prize===j?'奖品':m.scene.step>=2&&m.scene.opened===j?'空':'未揭晓'}}</text></g></g>
</g></svg>
</section>
</article>
<p v-if="ready&&!filtered.length">还没有相关记录。</p>
</template>
<style scoped>
.archive section{border-top:1px solid #ac93656b;padding:15px 0}.archive p,.archive pre{white-space:pre-wrap;overflow-wrap:anywhere}.archive pre{background:#173254;color:#fff5da;padding:14px}.archive svg{width:100%;max-height:360px}.recording{display:flex;align-items:center;gap:10px;margin-top:12px}.recording textarea{flex:1;min-height:74px}.archive h2{font-size:30px;margin:22px 0 12px}
</style>