<script setup lang="ts">
import {computed,watch,onMounted,onBeforeUnmount,ref} from 'vue'
import {routes} from '../web/.vitepress/theme/voyage/routes'
import {missionKind} from '../web/.vitepress/theme/paper/leaves'
import {followRoom, request, message, owner, type Room, type Advice,type Share,type Diagnosis} from '../web/.vitepress/theme/classroom/api'
import VoteSky from '../web/.vitepress/theme/classroom/VoteSky.vue'
import Compare from '../web/.vitepress/theme/classroom/Compare.vue'
import {followup} from '../web/.vitepress/theme/classroom/followup'
import World from '../web/.vitepress/theme/creator/World.vue'
const picks=ref<string[]>([])
const shared=computed(()=>picks.value.map(id=>room.value?.shares?.find(s=>s.id===id)).filter((s):s is Share=>!!s))
const comparison=computed(()=>active.value==='show'&&shared.value.length===2)
const pending=ref<Diagnosis>()
function toggle(id:string){
 picks.value=picks.value.includes(id)?picks.value.filter(i=>i!==id):[...picks.value.slice(-1),id]
}
function ask(r:Diagnosis){
 const draft=followup(r.chapter)
 q.value=draft.question;labels.value=draft.options.join('\n')
 pending.value=r;active.value='ask'
}
const props=defineProps<{classes:{id:number,name:string}[];selected?:string}>()
const groups=computed(()=>props.classes||[])
const group=ref('')
const busy=ref(false),error=ref(''),offline=ref(''),room=ref<Room>()
const pages=ref<{route:string;title:string;group:string}[]>([])
const page=ref(''),lab=ref(6),badge=ref<{url:string;image:string}>()
const q=ref('移走飞船后，怎样保留查找路径？')
const labels=ref('直接清空\n留下删除标记\n跳过后面的所有船')
const active=ref('sync'),advice=ref<Advice>(),coaching=ref(false)
const stateKey='plex:teaching-room:'+owner
const tabs=[['sync','同步讲解'],['ask','课堂预测'],['pair','双人协作'],['show','学生展台'],['inspect','课堂诊断']]
const title=computed(()=>groups.value.find(c=>c.id===room.value?.class_id)?.name)
const loop=followRoom(room,offline,()=>{},finish)
const local=['localhost','127.0.0.1','[::1]'].includes(location.hostname)
const big=ref(false)
const ack=ref(false)
watch(()=>room.value?.shares?.map(s=>s.id).join(),()=>{
 picks.value=shared.value.map(s=>s.id)
})
function finish(){
  pending.value=undefined
  picks.value=[]
  loop.stop()
  room.value=undefined
  badge.value=undefined
  ack.value=false
  big.value=false
  advice.value=undefined
  active.value='sync'
  sessionStorage.removeItem(stateKey)
}
async function open(data:Room){
  room.value=data
  sessionStorage.setItem(stateKey,data.code)
  loop.start(data.code)
  if(!local)badge.value=await request('rooms/'+data.code+'/badge?origin='+encodeURIComponent(location.origin))
}
async function launch(){
  if(!group.value){error.value='请选择授课班级。';return}
  busy.value=true;error.value='';offline.value=''
  try{
    await open(await request<Room>('rooms',{class_id:Number(group.value)}))
  }catch(e){error.value=message(e)}
  finally{busy.value=false}
}
async function set(action:string,options:Record<string,unknown>={}){
  if(!room.value||busy.value)return
  error.value='';busy.value=true
  loop.stop()
  try{
    const next=await request<Room>('rooms/'+room.value.code+'/teacher',{action,...options})
    if(next.ended){finish();return}
    if(action==='ask')pending.value=undefined
    room.value=next
  }catch(e){error.value=message(e)}
  finally{busy.value=false;if(room.value)loop.start(room.value.code)}
}
async function diagnose(){
  const code=room.value?.code
  if(!code)return
  coaching.value=true;error.value=''
  try{
    const res=await request<Advice>('rooms/'+code+'/coach',{},'POST',22000)
    if(code===room.value?.code)advice.value=res
  }catch(e){error.value=message(e)}
  finally{coaching.value=false}
}
function step(e:KeyboardEvent){if(e.key==='Escape')big.value=false}
onMounted(async()=>{
  group.value=String(props.selected||groups.value[0]?.id||'')
  const code=sessionStorage.getItem(stateKey)
  window.addEventListener('keydown',step)
  if(code)try{await open(await request('rooms/'+code))}catch(e){finish();offline.value=message(e)}
  try{
    const m=await fetch('/book/manifest.json').then(r=>r.json())
    pages.value=m.pages.filter((s:{route:string})=>s.route.startsWith('/read/'))
    page.value=pages.value.find(x=>x.route.endsWith('hash_collision'))?.route||pages.value[0]?.route
  }catch{error.value='章节目录加载失败。刷新后重试。'}
})
onBeforeUnmount(()=>{loop.stop();window.removeEventListener('keydown',step)})
</script>
<template>
<section class="lesson" aria-label="课堂互动">
  <div class="class-top"><strong>✦ 课堂互动</strong><span v-if="room">{{title}}　{{room.seats}} 人加入</span>
    <template v-if="room"><button @click="big=true">投屏</button>
      <button v-if="!ack" @click="ack=true">下课</button>
      <template v-else><button :disabled="busy" @click="set('end')">确认结束并清空本堂互动</button><button @click="ack=false">取消</button></template>
    </template>
  </div>
  <p v-if="error||offline" role="alert">{{error||offline}}</p>
  <div class="new-class" v-if="!room">
    <label>授课班级　<select v-model="group" aria-label="授课班级"><option v-for="c in groups" :key="c.id" :value="String(c.id)">{{c.name}}</option></select></label>
    <button class="primary" :disabled="!group||busy" @click="launch">发起或继续课堂</button>
    <div v-if="!groups.length">暂未分配授课班级。</div>
  </div>
  <template v-else>
    <div class="room-line">
      <button v-if="badge" class="stamp" @click="big=true"><img :src="badge.image" alt="学生加入二维码"/></button>
      <div><span>课堂码</span><b class="code">{{room.code}}</b>

      </div>
      <div class="phase"><strong>{{room.pause?'实验暂停':room.mode==='follow'?'跟随讲解':'自由探索'}}</strong>
      <span v-if="room.page">{{room.page.includes('#paper-')?'主实验 · ':''}}{{pages.find(p=>room?.page?.split('#')[0]===p.route)?.title}}</span></div>
    </div>
    <nav><button v-for="t in tabs" :key="t[0]" :aria-pressed="active===t[0]" @click="active=t[0]">{{t[1]}}</button></nav>
    <div v-if="active==='sync'" class="portal">
      <div class="lesson-grid">
        <label>教材小节<select v-model="page"><option v-for="p in pages" :key="p.route" :value="p.route">{{p.group}} · {{p.title}}</option></select></label>
        <button :disabled="busy||!page" @click="set('navigate',{page})">同步书页</button>
        <label>正文主实验<select v-model="lab"><option v-for="(r,i) in routes" :value="i" :key="i">{{i}} · {{r[1]}}</option></select></label>
        <button class="primary" :disabled="busy" @click="set('navigate',{page:'/read/'+routes[lab][0]+'#paper-'+missionKind(lab)+'@0'})">同步实验</button>
      </div>
      <div class="actions">
        <button :disabled="busy" @click="set(room.pause?'resume':'pause')">{{room.pause?'继续实验':'暂停实验'}}</button>
        <button :disabled="busy" @click="set(room.mode==='follow'?'explore':'follow')">{{room.mode==='follow'?'自由探索':'重新跟随'}}</button>
      </div>

    </div>
    <div v-if="active==='ask'" class="portal ballot">
      <div v-if="!room.poll"><h3 v-if="pending">追问 · {{pending.reason}}</h3><label>预测问题<input v-model.trim="q" maxlength="200"/></label>
        <label>选项（每行一个）<textarea rows="4" v-model="labels" maxlength="310"/></label>
        <button :disabled="busy" class="primary" @click="set('ask',{question:q,options:labels.split('\n').map(v=>v.trim()).filter(Boolean)})">发布预测</button>
      </div>
      <div v-else><h3>{{room.poll.question}}</h3><p>{{room.poll.votes}} 份提交　{{room.poll.published?'已公布':'投票中'}}</p>
        <div class="actions"><button class="primary" :disabled="busy||room.poll.published" @click="set('publish',{id:room.poll.id})">公布并锁定</button>
        <button v-if="room.poll.published" :disabled="busy" @click="set('repeat',{id:room.poll.id})">再投一次</button>
        <button :disabled="busy" @click="set('clear')">{{pending?'结束并编辑追问':'结束本题'}}</button></div>
      </div>
      <VoteSky :poll="room.poll" :seats="room.seats"/>
    </div>
    <div v-if="active==='pair'" class="portal">
       <h3>双轨救援港 · 两人接力</h3>
       <p>装载员控制 A、B、C 依次进入两格港口，调度员选择首尾出港，目标顺序为 B → A → C。完成后可以换岗。</p>
       <button :disabled="busy" @click="set(room.paired?'solo':'pair')">{{room.paired?'结束并清空分组':'开放双人协作'}}</button>
       <p v-if="room.paired">学生在课堂面板中自愿配对，按加入顺序分组。</p>
       <div v-for="g in room.groups" :key="g.index">第 {{g.index}} 组　{{g.size}}/2　{{g.out.join(' → ')||'准备装载'}}　{{g.out.join('')==='BAC'?'已完成':''}}　换岗 {{g.attempts}} 次</div>
    </div>
    <div class="portal" v-if="active==='show'">
       <p v-if="!room.shares?.length">暂无学生分享。</p>
       <div v-else-if="room.shares.length>1" class="actions">
         <button v-for="(s,i) in room.shares" :key="s.id" :aria-pressed="picks.includes(s.id)" @click="toggle(s.id)">方案 {{i+1}} · {{s.title}}</button>
         <button class="primary" v-if="comparison" @click="big=true">匿名投屏</button>
       </div>
       <Compare v-if="comparison&&!big" :shares="shared"/>
       <details v-for="(s,i) in room.shares" :key="s.id"><summary>方案 {{i+1}} · {{s.title}}</summary>
         <World v-if="s.design" :design="s.design"/>
         <ol><li v-for="(item,i) in s.steps" :key="i">{{item}}</li></ol>
         <button :disabled="busy" @click="set('feature',{id:room.featured?.id===s.id?null:s.id})">{{room.featured?.id===s.id?'停止展示':'向全班展示'}}</button>
       </details>
    </div>
    <div v-if="active==='inspect'" class="portal">

       <p v-if="!room.reports?.length">本堂暂无错误记录。</p>
       <section v-for="r in room.reports" :key="r.chapter+r.reason" class="issues">
        <div class="actions"><h3>{{routes[r.chapter][1]}} · {{r.reason}}</h3><button @click="ask(r)">发起追问</button></div>
        <details><summary>{{r.learners}} 人 · {{r.occurrences}} 次 · {{r.repeated}} 人重复</summary>
        <div v-for="v in r.evidence" :key="v.at+v.name">{{new Date(v.at).toLocaleTimeString()}}　{{v.name}}　{{pages.find(p=>p.route==='/read/'+v.section)?.title||routes[r.chapter][1]}}</div>
        </details>
       </section>
       <button :disabled="coaching||!room.reports?.length" @click="diagnose">{{coaching?'正在分析…':'请小 E 建议下一步'}}</button>

       <blockquote v-if="advice"><b>{{advice.source==='model'?'小 E':'本地教学建议'}}</b>　{{advice.focus.reason}}　{{advice.focus.learners}} 人，{{advice.focus.repeated}} 人重复<p>{{advice.advice}}</p></blockquote>
    </div>
    <Teleport to="body"><div v-if="big" class="sky-projection" :class="{duo:comparison}" role="dialog" aria-label="课堂投屏">
      <template v-if="comparison">
        <button class="back" @click="big=false">返回讲台</button>
        <Compare :shares="shared"/>
      </template>
      <template v-else>
      <div><h1>✦ 课堂互动</h1><p>课堂码　{{room.code}}</p><img v-if="badge" :src="badge.image" alt="加入课堂"/>
       <button @click="big=false">返回讲台</button>
      </div>
      <div><template v-if="room.featured&&active!=='ask'">
        <h2>{{room.featured.title}}</h2>
        <World v-if="room.featured.design" :design="room.featured.design"/><ol><li v-for="(s,i) in room.featured.steps" :key="i">{{s}}</li></ol>
      </template><template v-else>
        <h2>{{room.poll?.question||title}}</h2>
        <VoteSky :poll="room.poll?.published?room.poll:room.poll?{...room.poll,totals:undefined}:undefined" :seats="room.seats"/>
        <div v-if="room.poll&&!room.poll.published"><p v-for="(label,i) in room.poll.options" :key="i">{{'ABCDE'[i]}}　{{label}}</p><button :disabled="busy" @click="set('publish',{id:room.poll.id})">公布并锁定</button></div>
      </template></div>
      </template>
    </div></Teleport>
  </template>
</section>
</template>
<style scoped>
.lesson{color:#132d58;margin:26px 0;padding:22px clamp(14px,3vw,32px);border-radius:4px;background:radial-gradient(ellipse at 97% 0,#e7d2ac88,transparent 38%),linear-gradient(90deg,#fffbf1,#f6ebd1);border:1px solid #c1a470;box-shadow:inset 0 0 0 4px #fcf5e5,inset 0 0 0 5px #dfceb0,0 5px 14px #5c402718;overflow-wrap:anywhere}
.lesson :is(select,input,textarea){background:#fffaf1;border:1px solid #b19978;color:#122c50;border-radius:3px;padding:8px;max-width:100%;min-width:0;font:inherit}
.lesson :is(input,textarea){width:100%;box-sizing:border-box}
.lesson label{gap:4px;margin:8px 0;display:grid;min-width:0}
.class-top,.room-line,.lesson nav,.new-class,.actions{display:flex;align-items:center;flex-wrap:wrap;gap:9px 14px}
.class-top strong{font:bold 28px Georgia,SimSun,serif;margin-right:auto}
.lesson button,.sky-projection button{margin:0;background:#fdf4de;border:1px solid #a17b45;color:#17325a;border-radius:4px;padding:8px 15px;min-height:35px;cursor:pointer;transition:.18s}
.lesson button:hover,.lesson button:focus-visible,.sky-projection button:hover{box-shadow:0 2px 9px #89602c33;transform:translateY(-1px)}
.lesson button.primary,.lesson button[aria-pressed=true],.sky-projection button{background:#173563;color:#fff5dc;border-color:#0d2747}
.lesson button:disabled{opacity:.6;cursor:default}
.room-line{margin:20px 0}
.room-line .phase{margin-left:auto;display:grid;justify-items:end}
.room-line .stamp{background:white;padding:4px;line-height:0}
.room-line .stamp img{width:108px}
.room-line .code{font:700 32px Georgia,serif;margin-left:14px;letter-spacing:5px}
.lesson p{margin:9px 0;color:#405574}
.lesson [role=alert]{color:#943e25}
.lesson nav{padding:10px 0;border-block:1px solid #d4bf97}
.lesson nav button{border:none;background:transparent}
.portal{padding:16px 0 0}
.portal .lesson-grid{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:0 12px;align-items:end}
.lesson-grid button{margin-bottom:8px}
.ballot{display:grid;gap:28px;grid-template-columns:minmax(0,1fr) minmax(260px,1fr)}
.portal details{padding:8px 0;border-bottom:1px solid #dac59d;margin-bottom:9px}
.portal summary{cursor:pointer}
.sky-projection{position:fixed;inset:0;display:grid;grid-template-columns:minmax(190px,28%) 1fr;gap:4vw;align-items:center;padding:5vh 7vw;overflow:auto;z-index:500;color:#112c55;background:linear-gradient(93deg,#f7e9ca,#fff9eb);font:clamp(17px,2.3vw,28px)/1.6 Georgia,SimSun,serif}
.sky-projection img{display:block;width:min(200px,100%);margin:15px 0 30px;border:2px solid #a57b44}
.sky-projection h2{margin-bottom:16px;font-size:1.1em;overflow-wrap:anywhere}
.sky-projection li,.sky-projection p{overflow-wrap:anywhere;margin:6px 0}
.sky-projection :deep(.orb-vote svg){max-height:50vh}
.sky-projection :deep(.tally){font-size:clamp(16px,1.8vw,26px)}
@media(max-width:700px){.ballot,.sky-projection{grid-template-columns:minmax(0,1fr)}.sky-projection img{width:120px}.lesson nav{gap:3px}.lesson button{padding:7px 9px}.lesson .room-line{margin:12px 0}.class-top strong{font-size:23px}.room-line .phase{margin:0;justify-items:start}.room-line .stamp img{width:84px}.new-class label{width:100%}}
@media(prefers-reduced-motion:reduce){.lesson button,.sky-projection button{transition:none}}
.sky-projection.duo{display:block;padding:4vh 5vw;background:radial-gradient(ellipse at center,#173359,#08172f);box-sizing:border-box}
.sky-projection .back{display:block;margin-left:auto;font-size:18px}
.issues h3{margin-right:auto;font:700 22px 'SimSun',serif}
.lesson button,.sky-projection button{font-size:16px}
@media(max-width:490px){.portal .lesson-grid{grid-template-columns:minmax(0,1fr)}.lesson nav button,.lesson button{font-size:15px}}
</style>
