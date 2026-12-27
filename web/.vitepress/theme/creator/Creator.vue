<script setup lang="ts">
import {computed,onMounted,onBeforeUnmount,ref,watch} from 'vue'
import {ArrowLeft,ChevronLeft,ChevronRight,Pause,Play,RotateCcw,X} from 'lucide-vue-next'
import {getLearning,updateLearning} from '../learning-store'
import {record} from '../fieldbook/hub'
import {routes} from '../voyage/routes'
import {classroomPaused} from '../classroom/state'
import {request,owner,message,type Room} from '../classroom/api'
import {chapterOf,key,names,sample,study,summary,valid,type Design,type Kind,type Work,type Point} from './engine'
import World from './World.vue'
const props=defineProps<{chapter:number;initial?:Design}>()
const emit=defineEmits<{close:[]}>()
const root=ref<HTMLDialogElement>(),file=ref<HTMLInputElement>()
const clone=(d:Design):Design=>JSON.parse(JSON.stringify(d))
const d=ref<Design>(sample('graph'))
const mode=ref<'edit'|'run'|'challenge'|'saved'|'share'>('edit')
const draft=ref(''),name=ref(''),guess=ref(''),feedback=ref(''),status=ref('')
const selected=ref(0),from=ref(0),to=ref(1),cost=ref(1)
const saved=ref<Work[]>([]),busy=ref(false),page=ref(0),playing=ref(false)
const classCode=ref(''),mine=ref('')
const current=computed(()=>valid(d.value)?study(d.value):null)
const last=computed(()=>Math.max(...(current.value?.lanes.map(l=>l.frames.length)??[1]))-1)
const numbers=computed(()=>draft.value.trim().split(/[\s,，、]+/).map(Number))
const ready=computed(()=>!!current.value&&(d.value.kind!=='sort'||numbers.value.join()===d.value.values.join()))
const edge=computed(()=>d.value.kind==='graph'?d.value.links.findIndex(([a,b])=>a===from.value&&b===to.value||a===to.value&&b===from.value):-1)
const mark=computed(()=>d.value.kind==='graph'?d.value.links[edge.value]:undefined)
const preview=computed(()=>current.value?summary(d.value):[])
const savedKey=()=>sessionStorage.getItem('plex:classroom:'+owner)||''
function begin(next:Design,title=names[next.kind],challenge=false){
 if(!valid(next)){status.value='作品参数有误。';return}
 d.value=clone(next)
 name.value=title
 selected.value=from.value=0;to.value=1;cost.value=1
 draft.value=next.kind==='sort'?next.values.join(' '):''
 choose(challenge?'challenge':'edit')
}
function choose(next:typeof mode.value){
 playing.value=false;mode.value=next;page.value=0;status.value=feedback.value=guess.value=''
 if(next==='share')classCode.value=savedKey()
}
function tab(k:Kind){
 if(k!==d.value.kind)begin(sample(k))
 else choose('edit')
}
function updateList(){
 if(valid({kind:'sort',values:numbers.value}))d.value={kind:'sort',values:[...numbers.value]}
}
function selectNode(i:number){
 selected.value=i
 if(i!==to.value){from.value=to.value;to.value=i}
}
function selectEdge(i:number){
 if(d.value.kind!=='graph')return
 const [a,b]=d.value.links[i]
 from.value=a;to.value=b;selected.value=b
}
function position(i:number,p:Point){if(d.value.kind==='graph')d.value.nodes[i]=p}
function add(){
 const g=d.value
 if(g.kind!=='graph'||g.nodes.length>=8)return
 const pts:Point[]=[]
 for(const y of [62,273,169])for(let x=72;x<662;x+=98)pts.push([x,y])
 const gap=([x,y]:Point)=>Math.min(...g.nodes.map(([u,v])=>Math.hypot(x-u,y-v)))
 const p=pts.sort((a,b)=>gap(b)-gap(a))[0]
 g.nodes.push(p);selectNode(g.nodes.length-1)
}
function remove(){
 const g=d.value,i=selected.value
 if(g.kind!=='graph'||g.nodes.length<=2)return
 const renumber=(v:number)=>v>i?v-1:v
 g.nodes.splice(i,1)
 g.links=g.links.filter(([a,b])=>a!==i&&b!==i).map(([a,b,w,on])=>[renumber(a),renumber(b),w,on])
 g.start=renumber(g.start);g.end=renumber(g.end)
 if(g.start>=g.nodes.length||g.start===g.end)g.start=g.end===0?1:0
 if(g.end>=g.nodes.length)g.end=g.start===0?1:0
 from.value=selected.value=0;to.value=1
}
function connect(){
 if(d.value.kind==='graph'&&from.value!==to.value&&edge.value<0&&Number.isInteger(cost.value)&&cost.value>=1&&cost.value<=99)d.value.links.push([from.value,to.value,cost.value,true])
}
function answer(){
 const result=current.value
 if(!result||!guess.value.trim()||!Number.isInteger(Number(guess.value)))return
 const ok=Number(guess.value)===result.answer
 const chapter=chapterOf(d.value)
 void record('创作挑战',names[d.value.kind]+' · '+result.question+'　'+guess.value,ok,chapter,routes[chapter][0])
 choose('run');feedback.value=ok?'预测正确':'再看一次推演'
 playing.value=true
}
function clean(data:Work[]){
 return Array.isArray(data)?data.filter(w=>w&&typeof w.id==='string'&&Number.isFinite(w.at)&&typeof w.title==='string'&&valid(w.design)):[]
}
function work():Work{
 return {id:Date.now()+'-'+Math.random().toString(36).slice(2),title:name.value.trim()||names[d.value.kind],chapter:chapterOf(d.value),at:Date.now(),steps:preview.value,design:clone(d.value)}
}
async function store(){
 if(!ready.value||busy.value)return
 busy.value=true
 const w=work()
 try{
  saved.value=await updateLearning<Work[]>(key,[],old=>[w,...clean(old)])
  await record('星际创作',w.title+' · '+w.steps.join('，'),undefined,w.chapter,routes[w.chapter][0])
  status.value='已保存至我的作品'
 }catch{status.value='未能保存，请下载作品。'}
 finally{busy.value=false}
}
function download(){
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(d.value)],{type:'application/json'}))
 a.href=url;a.download=names[d.value.kind]+'.json';a.click()
 setTimeout(()=>URL.revokeObjectURL(url),1500)
}
async function upload(){
 const item=file.value?.files?.[0]
 if(!item)return
 file.value!.value=''
 try{
  if(item.size>12000)throw Error()
  const next=JSON.parse(await item.text())
  if(!valid(next))throw Error()
  begin(next,names[next.kind],true)
 }catch{status.value='请选取有效的创作舱作品。'}
}
async function share(undo=false){
 if(busy.value||!classCode.value||classCode.value!==savedKey()){status.value='请先加入课堂。';return}
 busy.value=true
 try{
  const result=await request<Room>('rooms/'+classCode.value+'/student',undo?{action:'withdraw',id:mine.value}:{action:'share',title:names[d.value.kind],steps:preview.value,design:d.value})
  mine.value=result.mine?.id||''
  status.value=undo?'已撤回':'已发给老师'
 }catch(e){status.value=message(e)}
 finally{busy.value=false}
}
function step(i:number){page.value=Math.min(last.value,Math.max(0,i));if(page.value===last.value)playing.value=false}
let timer:number|undefined
watch(playing,v=>{
 clearInterval(timer)
 if(v){if(page.value===last.value)page.value=0;timer=window.setInterval(()=>step(page.value+1),770)}
})
watch(classroomPaused,v=>{if(v)emit('close')})
onMounted(async()=>{
 root.value?.showModal()
 const k=[14,15].includes(props.chapter)?'cargo':props.chapter===11?'sort':'graph'
 const initial=props.initial||sample(k)
 if(!props.initial&&props.chapter===15&&initial.kind==='cargo')initial.split=true
 begin(initial,names[initial.kind],!!props.initial)
 saved.value=clean(await getLearning<Work[]>(key,[]))
})
onBeforeUnmount(()=>clearInterval(timer))
</script>
<template>
<Teleport to="body">
 <dialog ref="root" class="creator" aria-label="星际创作舱" @cancel.prevent="emit('close')" @keydown.stop @pointerdown.stop @wheel.stop>
  <header>
   <h2>✧ 星际创作舱</h2>
   <nav><button v-for="(label,k) in names" :key="k" :aria-pressed="d.kind===k&&mode!=='saved'" @click="tab(k)">{{label}}</button></nav>
   <button :aria-pressed="mode==='saved'" @click="choose('saved')">我的作品</button>
   <button aria-label="关闭创作舱" @click="emit('close')"><X/></button>
  </header>
  <main v-if="mode==='saved'">
    <div class="row"><button @click="choose('edit')"><ArrowLeft/> 返回</button><h3>我的作品</h3><button @click="file?.click()">导入挑战</button>
    <input hidden ref="file" type="file" accept=".json" @change="upload"></div>
    <p v-if="!saved.length">还没有保存的作品。</p>
    <div class="works"><div v-for="w in saved" :key="w.id">
      <World :design="w.design"/>
      <h3>{{w.title}}</h3>
      <div class="row">{{new Date(w.at).toLocaleDateString()}}<button @click="begin(w.design,w.title)">编辑</button><button @click="begin(w.design,w.title,true)">挑战</button></div>
    </div></div>
  </main>
  <main v-else-if="mode==='run'&&current">
   <div class="row"><button @click="choose('edit')"><ArrowLeft/> 修改</button><h3>{{feedback||name}}</h3><span v-if="page===last">{{current.explain}}</span></div>
   <div class="duet">
    <div v-for="lane in current.lanes" :key="lane.name">
     <h3>{{lane.name}}</h3>
     <World :design="d" :frame="lane.frames[Math.min(page,lane.frames.length-1)]"/>
     <p>{{lane.frames[Math.min(page,lane.frames.length-1)].caption}}</p>
    </div>
   </div>
   <div class="transport">
    <button aria-label="重来" @click="playing=false;step(0)"><RotateCcw/></button>
    <button aria-label="上一步" :disabled="!page" @click="playing=false;step(page-1)"><ChevronLeft/></button>
    <button class="play" :aria-label="playing?'暂停':'播放'" @click="playing=!playing"><Pause v-if="playing"/><Play v-else/></button>
    <button aria-label="下一步" :disabled="page===last" @click="playing=false;step(page+1)"><ChevronRight/></button>
    <input type="range" min="0" :max="last" :value="page" aria-label="推演进度" @input="playing=false;step(Number(($event.target as HTMLInputElement).value))"/>
    {{page+1}} / {{last+1}}
   </div>
  </main>
  <main v-else class="studio">
   <div>
    <World :design="d" :edit="mode==='edit'&&d.kind==='graph'" :selected="mode==='edit'?selected:undefined" :edge="mode==='edit'?edge:undefined" @position="position" @node="selectNode" @link="selectEdge"/>
    <div v-if="mode==='edit'" class="row">
     <input v-model="name" maxlength="36" placeholder="作品名称" aria-label="作品名称" class="name"/>
     <button @click="begin(sample(d.kind))">重置</button>
     <button :disabled="!ready" @click="choose('challenge')">挑战</button>
     <button class="primary" :disabled="!ready" @click="choose('run');playing=true"><Play/> 对照运行</button>
    </div>
   </div>
   <aside v-if="mode==='challenge'&&current">
    <h3>{{name}}</h3>
    <p v-if="d.kind==='cargo'">容量 {{d.capacity}} 吨</p>
    <form @submit.prevent="answer">
     <label>{{current.question}}<input type="text" inputmode="text" required pattern="-?[0-9]+" v-model.trim="guess" maxlength="6" aria-label="我的预测"/></label>
     <button class="primary">验证预测</button>
    </form>
    <button @click="choose('edit')">修改参数</button>
   </aside>
   <aside v-else-if="mode==='share'">
    <h3>分享挑战</h3>
    <p>{{names[d.kind]}}</p>
    <div v-for="s in preview" :key="s">{{s}}</div>
    <button @click="download">下载作品</button>
    <template v-if="classCode">
     <p>将参数与结果发给老师，可匿名向全班展示，并替换上次分享。</p>
     <button :disabled="busy" class="primary" @click="share()">发给老师 · {{classCode}}</button>
     <button v-if="mine" :disabled="busy" @click="share(true)">撤回作品</button>
    </template>
    <button @click="choose('edit')">返回编辑</button>
   </aside>
   <aside v-else>
    <template v-if="d.kind==='graph'">
     <div class="row"><h3>星站 {{selected+1}}</h3><button :disabled="d.nodes.length>=8" @click="add">加站</button><button :disabled="d.nodes.length<=2" @click="remove">删站</button></div>
     <div class="row"><label>起点 <select v-model="d.start"><option v-for="(_,i) in d.nodes" :key="i" :disabled="d.end===i" :value="i">{{i+1}}</option></select></label>
      <label>终点 <select v-model="d.end"><option v-for="(_,i) in d.nodes" :key="i" :disabled="d.start===i" :value="i">{{i+1}}</option></select></label></div>
     <hr/>
     <h3>双向航线</h3>
     <div class="row"><select aria-label="航线一端" v-model="from"><option v-for="(_,i) in d.nodes" :key="i" :value="i" :disabled="i===to">{{i+1}}</option></select>—<select aria-label="航线另一端" v-model="to"><option v-for="(_,i) in d.nodes" :key="i" :value="i" :disabled="i===from">{{i+1}}</option></select>
     <label>燃料 <input v-if="mark" v-model.number="mark[2]" type="number" min="1" max="99"/><input v-else v-model.number="cost" type="number" min="1" max="99"/></label></div>
     <div v-if="mark" class="row"><button @click="mark[3]=!mark[3]">{{mark[3]?'断航':'复航'}}</button><button @click="d.links.splice(edge,1)">移除航线</button></div>
     <button v-else :disabled="!Number.isInteger(cost)||cost<1||cost>99" @click="connect">连接两站</button>
    </template>
    <template v-if="d.kind==='sort'">
     <h3>货箱编号</h3>
     <input aria-label="货箱编号" :value="draft" @input="draft=($event.target as HTMLInputElement).value;updateList()" maxlength="70"/>
     <p>输入 2 至 10 个编号，范围 1–99，以空格分隔。</p>
     <div class="row"><button @click="draft='1 2 3 4 5 6';updateList()">顺序</button><button @click="draft='6 5 4 3 2 1';updateList()">逆序</button><button @click="draft='3 3 1';updateList()">重号</button></div>
    </template>
    <template v-if="d.kind==='cargo'">
     <label>容量 <input type="number" min="1" max="50" v-model.number="d.capacity"/> 吨</label>
     <label><input type="checkbox" v-model="d.split"/> 允许按单价拆分</label>
     <div class="cargo"><span></span><span>重量</span><span>价值</span><span></span>
      <template v-for="(pair,i) in d.items" :key="i"><b>{{'ABCDEFG'[i]}}</b><input type="number" :aria-label="'重量 '+(i+1)" min="1" max="50" v-model.number="pair[0]"/><input type="number" :aria-label="'价值 '+(i+1)" min="1" max="999" v-model.number="pair[1]"/><button :disabled="d.items.length===1" :aria-label="'删除货物 '+(i+1)" @click="d.items.splice(i,1)">×</button></template>
     </div>
     <button :disabled="d.items.length>=7" @click="d.items.push([1,10])">添加货物</button>
    </template>
    <p v-if="!ready" role="alert">{{d.kind==='graph'?'燃料为 1–99 的整数':d.kind==='cargo'?'容量和重量为 1–50，价值为 1–999，均为整数。':'请检查编号。'}}</p>
   </aside>
  </main>
  <footer><span role="status">{{status}}</span><template v-if="mode==='run'||mode==='edit'"><button :disabled="!ready||busy" @click="store">保存作品</button><button :disabled="!ready" @click="choose('share')">分享挑战</button></template></footer>
 </dialog>
</Teleport>
</template>
<style scoped src="./creator.css"></style>
