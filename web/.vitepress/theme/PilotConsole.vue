<script setup lang="ts">
import {ref,onMounted,onBeforeUnmount,nextTick} from 'vue'
import {chapters} from './paper/leaves'
import {restorePilot,download,getLearning} from './learning-store'
import {flushLearning} from './learning-flush'
import {bookChat} from './ebook-chat'
import {account} from './plex-client'
const binary='/read/chapter_searching/binary_search#bs-sky-left@0'
const scenes=[
 ['星轨书库','/'],['翻开教材','/read/cover'],['章节星系','/library/plex-programming/contents'],
 ['三门问题','/read/unit/monty/rules#paper-doors@0'],['约瑟夫环','/read/chapter_array_and_linkedlist/josephus#paper-ring@0'],
 ['星际配送','/read/unit/lab/dispatch#paper-dispatch@0'],['星舰分治','/read/chapter_divide_and_conquer/divide_and_conquer#paper-merge@0'],
 ['小 E 答疑',binary],['学习档案',binary]]
const open=ref(false),active=ref(sessionStorage.getItem('plex-stage')==='yes'),valid=ref(true),busy=ref(false)
const note=ref('按 Alt + Shift + P 打开或收起控制台'),checks=ref<string[]>([]),backup=ref(false)
const tips=['三门问题 · 初选命中概率为 1/3。知情主持人必开羊门且总允许换门时，换门的胜率为 2/3。','约瑟夫环 · 每轮从出列者的下一位重新报 1，跳过空位。','星际配送 · 无权图中的广度优先搜索按跳数逐层扩展。','星舰分治 · 两列已经有序时，最小值只可能在两个队首。']
async function authorized(){
 const ok=account()?.username==='GeniusPilot'&&(await fetch('/__plex/demo-records',{cache:'no-store'})).ok
 if(!ok){valid.value=false;open.value=false;active.value=false;sessionStorage.removeItem('plex-stage')}
 return ok
}
async function windowClear(){window.dispatchEvent(new Event('plex-reset-dialogue'));note.value='本次聊天已清空'}
function toggle(){active.value=!active.value;sessionStorage.setItem('plex-stage',active.value?'yes':'no')}
async function launch(i:number){
 if(busy.value||!valid.value)return
 try{
 if(!await authorized())return
 if(!active.value)toggle()
 await flushLearning()
 if(i>=7)sessionStorage.setItem('pilot-action',String(i))
 const url=scenes[i][1]
 if(location.pathname===url.split('#')[0]){
  history.replaceState(history.state,'',url)
  location.reload()
 }else location.assign(url)
 }catch{open.value=true;backup.value=true;note.value='连接失败，请留在当前场景使用备用讲解。'}
}
function key(e:KeyboardEvent){
 if(!valid.value||!e.altKey||!e.shiftKey||e.repeat)return
 if(e.code==='KeyP'){e.preventDefault();open.value=!open.value}
 if(active.value&&/^Digit[1-9]$/.test(e.code)&&!(e.target as Element)?.closest('input,textarea,[contenteditable]')){e.preventDefault();void launch(Number(e.code.slice(-1))-1)}
}
async function run(fn:()=>Promise<void>){
 if(busy.value)return
 busy.value=true
 try{if(await authorized())await fn()}catch(e){note.value=String(e);backup.value=true}finally{busy.value=false}
}
async function check(){
 checks.value=[];note.value='正在检查设备并用一道二分查找问题测试模型…'
 const gl=document.createElement('canvas').getContext('webgl2')
 checks.value.push(gl?'WebGL 2 可用':'请使用简化目录');gl?.getExtension('WEBGL_lose_context')?.loseContext()
 const mic=await navigator.mediaDevices?.enumerateDevices().catch(()=>[])
 checks.value.push(mic?.some(d=>d.kind==='audioinput')?'检测到麦克风':'未检测到麦克风')
 const reply=await bookChat({request_id:crypto.randomUUID(),message:'请用一句话说出二分查找的前提。'},AbortSignal.timeout(30000),()=>{})
 checks.value.push(reply.source?.startsWith('llm')?'模型已响应':'服务已响应 · '+reply.source);note.value=reply.reply.slice(0,110)
}
async function warm(){
 note.value='正在预加载…'
 await Promise.all([import('./paper/Doors.vue'),import('./paper/Ring.vue'),import('./paper/Dispatch.vue'),import('./paper/Merge.vue'),import('./paper/dispatch-3d'),import('./paper/ring-model'),...Object.keys(chapters).map(async id=>{
 const r=await fetch('/book/pages/'+id+'.json');if(!r.ok)throw Error('预加载失败 '+id);await r.json()
 })])
 note.value='四个实验模块和正文数据已预加载'
}
async function recover(){
 const copy=await getLearning('pilot-recovery',null)
 if(!copy){note.value='尚未执行过恢复操作';return}
 download('GeniusPilot-recovery.json',JSON.stringify(copy));note.value='已导出上次恢复前的备份'
}
async function reset(){
 if(!confirm('将下载当前汇报账号的备份，并恢复此浏览器中的初始学习记录。继续吗？'))return
 await flushLearning();await restorePilot();window.dispatchEvent(new Event('plex-reset-dialogue'));location.replace('/')
}
onMounted(async()=>{
 window.addEventListener('keydown',key,true)
 const action=sessionStorage.getItem('pilot-action');sessionStorage.removeItem('pilot-action')
 if(!action||!active.value)return
 await nextTick()
 for(let n=0;n<100;n++){
 await new Promise(r=>setTimeout(r,120))
 if(!document.querySelector('.book-host .bs-sky-left,.study-reader')||document.querySelector('.book-holder.loading'))continue
 if(action==='7')window.dispatchEvent(new Event('plex-pet-open'))
 else document.querySelector<HTMLButtonElement>('.bottom-progress')?.click()
 return
 }
 note.value='请等待书页加载后手动打开工具';open.value=true
})
onBeforeUnmount(()=>window.removeEventListener('keydown',key,true))
</script>
<template><Teleport to="body"><div v-if="valid" class="pilot" @keydown.stop @keydown.esc="open=false">
<button class="pilot-tab" :aria-expanded="open" @click="open=!open">{{active?'● 汇报中':'汇报台'}}</button>
<section v-if="open" aria-label="汇报控制台">
<header><strong>PLEX　/　汇报台</strong><button @click="open=false">关闭</button></header>
<button :aria-pressed="active" @click="toggle">{{active?'退出':'开启'}}演示模式</button>　Alt + Shift + 1–9
<nav><button v-for="([title],i) in scenes" :key="title" @click="launch(i)"><small>0{{i+1}}</small>{{title}}</button></nav>
<footer :inert="busy"><button @click="run(warm)">预加载实验</button><button @click="run(check)">设备与模型实测</button><button @click="backup=!backup">备用讲解</button>
<button @click="run(windowClear)">清空临时聊天</button><button @click="run(reset)">备份并恢复初始记录</button><button @click="run(recover)">导出上一次备份</button></footer>
<p role="status">{{note}}</p><p>{{checks.join('　·　')}}</p>
<div v-if="backup"><p v-for="t in tips" :key="t">{{t}}</p></div>
</section></div></Teleport></template>
<style>
.pilot{position:fixed;z-index:19000;top:10px;left:50%;translate:-50% 0;color:#d9eeff;font:13px/1.6 system-ui}
.pilot button{cursor:pointer;border-radius:12px;background:#112943;color:#e6f6ff;border:1px solid #80bdff44;padding:7px 12px;font:inherit}
.pilot .pilot-tab{position:fixed;left:clamp(90px,22vw,410px);white-space:nowrap;padding:4px 11px;font-size:11px;border-radius:30px}
.pilot button:hover,.pilot button[aria-pressed=true]{background:#135ea6;border-color:#87ddff}
.pilot section{position:absolute;top:42px;left:0;translate:-50%;width:min(480px,94vw);max-height:80dvh;overflow:auto;padding:20px;border:1px solid #6396c5;border-radius:24px;background:#08182bf7;box-shadow:0 24px 90px #000b;backdrop-filter:blur(24px)}
.pilot header,.pilot footer{display:flex;gap:7px;align-items:center;flex-wrap:wrap}.pilot header{justify-content:space-between;margin-bottom:15px;font-size:16px}.pilot nav{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin:16px 0}.pilot nav button{text-align:left;padding:10px}.pilot small{display:block;color:#86d9ff}.pilot p{margin:8px 0;color:#aaceef}
</style>