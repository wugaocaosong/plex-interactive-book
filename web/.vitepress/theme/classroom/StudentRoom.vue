<script setup lang="ts">
import {computed,defineAsyncComponent,onMounted,onBeforeUnmount,ref,watch} from 'vue'
import {followRoom, request, message, owner, role, type Room} from './api'
import {classroomPaused} from './state'
import {flushLearning} from '../learning-flush'
import {historyFor,titleFor} from '../paper/coach'
import {background,dirtyCloud} from './sync'
import VoteSky from './VoteSky.vue'
import CloudPanel from './CloudPanel.vue'

const Creator=defineAsyncComponent(()=>import('../creator/Creator.vue'))
const challenge=ref('')
const props=defineProps<{open?:boolean}>()
const emit=defineEmits<{close:[]}>()
const visible=ref(false),cloud=ref(false),busy=ref(false),code=ref('')
const room=ref<Room>(),offline=ref(''),error=ref('')
const draft=ref<{title:string;steps:string[]}>(),previewing=ref(false)
const pair=computed(()=>room.value?.pair)
const lost=computed(()=>!('BAC'.startsWith(pair.value?.out.join('')||'')))
const present=computed(()=>role()==='student'&&owner>0)
const cached='plex:classroom:'+owner
const pageKey=cached+':follow'
let ticker=0,pollId='',featureId='',paired=false,published=false
const loop=followRoom(room,offline,receive,()=>{
 error.value=offline.value
 offline.value=''
 finish()
})
function openRoom(){
 cloud.value=false
 visible.value=true
}
function openCloud(){
 cloud.value=true
 visible.value=true
}
function close(){
 if(classroomPaused.value){openRoom();return}
 visible.value=false
 emit('close')
}
function finish(){
 challenge.value=''
 offline.value=''
 loop.stop()
 sessionStorage.removeItem(cached)
 sessionStorage.removeItem(pageKey)
 classroomPaused.value=false
 room.value=undefined
 pairReset()
}
function pairReset(){
 pollId=featureId=''
 paired=published=false
 draft.value=undefined
 previewing.value=false
}
function codeFromLink(){
 const url=new URL(location.href)
 const incoming=url.searchParams.get('classroom')
 if(!incoming||!/^\d{6}$/.test(incoming))return
 code.value=incoming
 openRoom()
 url.searchParams.delete('classroom')
 history.replaceState(history.state,'',url)
}
async function receive(next:Room){
 const shouldOpen=(next.pause&&!classroomPaused.value)||(next.featured&&next.featured.id!==featureId)
   ||(next.poll&&(next.poll.id!==pollId||next.poll.published!==published))||(next.paired&&!paired)
 if(next.pause||challenge.value!==next.featured?.id)challenge.value=''
 classroomPaused.value=next.pause
 if(shouldOpen&&(!cloud.value||!visible.value||next.pause))openRoom()
 featureId=next.featured?.id||''
 pollId=next.poll?.id||''
 published=!!next.poll?.published
 paired=next.paired
 if(next.mode==='follow'&&!next.pause&&next.page&&next.page_id&&sessionStorage.getItem(pageKey)!==next.page_id){
   if(!/^\/read\/[\w/-]+(?:#[\w-]+(?:@\d+)?)?$/.test(next.page))throw Error('该章节不在教材内。')
   await flushLearning()
   if(room.value?.code!==next.code||room.value?.page_id!==next.page_id)return
   sessionStorage.setItem(pageKey,next.page_id)
   if(!next.poll&&!next.paired&&!next.featured)close()
   const dest=new URL(next.page,location.origin)
   // Reopen an experiment even when only the target paper fragment changed.
   if(location.pathname===dest.pathname){
    history.replaceState(history.state,'',dest)
    location.reload()
   }else location.assign(dest)
 }
}
async function act(action:string,extra:Record<string,unknown>={}){
 if(busy.value)return
 const target=room.value?.code||code.value.trim()
 if(!/^\d{6}$/.test(target)){error.value='请输入 6 位课堂码。';return}
 loop.stop()
 error.value=''
 busy.value=true
 try{
   const data=await request<Room>('rooms/'+target+'/student',{action,...extra})
   offline.value=''
   if(data.ended){finish();return}
   sessionStorage.setItem(cached,data.code)
   room.value=data
   if(action==='share')previewing.value=false
   await receive(data)
 }catch(e){error.value=message(e)}
 finally{busy.value=false;if(room.value)loop.start(room.value.code)}
}
function move(action:string){
 if(pair.value)void act(action,{key:pair.value.key,revision:pair.value.revision})
}
async function preview(){
 error.value=''
 const section=location.pathname.replace(/^\/read\//,'').replace(/\/$/,'')
 const steps=(await historyFor(section)).filter(s=>s.section===section).map(s=>s.text.trim().slice(0,260)).filter(Boolean).slice(-24)
 if(!steps.length){error.value='此页还没有可分享的步骤，请先在本章完成实验操作。';return}
 draft.value={title:(titleFor(section)||section).slice(0,100),steps}
 previewing.value=true
}
function esc(e:KeyboardEvent){
 if(e.key==='Escape'&&visible.value&&!challenge.value){e.stopPropagation();close()}
}
function backgroundSync(){if(!visible.value)void background()}
watch(()=>props.open,value=>{if(value)openRoom();else if(value===false)close()})
onMounted(()=>{
 if(props.open)openRoom()
 window.addEventListener('plex-classroom',openRoom)
 window.addEventListener('plex-cloud',openCloud)
 window.addEventListener('keydown',esc,true)
 if(!present.value)return
 codeFromLink()
 const saved=sessionStorage.getItem(cached)
 if(saved&&/^\d{6}$/.test(saved))loop.start(saved)
 ticker=window.setInterval(backgroundSync,35000)
 window.addEventListener('online',backgroundSync)
})
onBeforeUnmount(()=>{
 loop.stop()
 classroomPaused.value=false
 clearInterval(ticker)
 window.removeEventListener('online',backgroundSync)
 window.removeEventListener('plex-classroom',openRoom)
 window.removeEventListener('plex-cloud',openCloud)
 window.removeEventListener('keydown',esc,true)
})
</script>
<template>
<Teleport to="body">
 <button v-if="!visible&&(room||dirtyCloud||offline)" class="course-chip" @click="room||offline?openRoom():openCloud()">
  ✦ {{offline?'课堂连接中断':room?(room.pause?'讲解中':room.mode==='follow'?'跟随课堂':'自由探索')+' · '+room.code:'云端有更新'}}
 </button>
 <div v-if="visible" class="course-screen" @click.self="close" @keydown.stop @pointerdown.stop>
  <article class="course" role="dialog" aria-modal="true" :aria-label="cloud?'云存档':'课堂互动'">
   <header>
    <button :aria-pressed="!cloud" @click="openRoom">课堂互动</button>
    <button :aria-pressed="cloud" @click="openCloud">云存档{{dirtyCloud?' •':''}}</button>
    <button v-if="!classroomPaused" aria-label="关闭" @click="close">×</button>
   </header>
   <main>
    <p v-if="!present">请使用学生账号登录教材。</p>
    <CloudPanel v-else-if="cloud"/>
    <template v-else>
     <p role="alert" v-if="offline||error">{{error||offline}}</p>
     <form v-if="!room" @submit.prevent="act('join')">
      <h2>与全班一起探索</h2>
      <p>加入后将跟随老师翻页与讲解。</p>
      <label for="course-code">课堂码</label>
      <input id="course-code" autocomplete="off" inputmode="numeric" maxlength="6" placeholder="000000" v-model="code">
      <button type="submit" class="primary" :disabled="busy">加入课堂</button>
     </form>
     <template v-else>
      <div class="toolbar">
       <strong>{{room.code}} · {{room.seats}} 人加入</strong>
       <span>{{room.pause?'请听老师讲解':room.mode==='follow'?'跟随老师':'自由探索'}}</span>
       <button v-if="offline" @click="finish">停止本机跟随</button>
       <button :disabled="busy" @click="act('leave')">离开课堂</button>
      </div>
      <section v-if="room.poll">
       <h3>{{room.poll.question}}</h3>
       <div class="choices">
        <button v-for="(opt,i) in room.poll.options" :key="i" :disabled="busy||room.poll.published" :aria-pressed="room.poll.mine===i" @click="act('vote',{id:room.poll.id,option:i})">{{room.poll.mine===i?'✓ ':''}}{{opt}}</button>
       </div>
       <VoteSky v-if="room.poll.published" :poll="room.poll" :seats="room.seats"/>
       <p v-else>{{room.poll.mine!==null?'已提交预测，可改选。':'先选出你的预测。'}}</p>
      </section>
      <section v-if="room.featured">
       <h3>同学展台 · {{room.featured.title}}</h3>
       <button v-if="room.featured.design" class="primary" :disabled="room.pause" @click="challenge=room.featured.id">接受挑战</button>
       <ol v-else><li v-for="(s,i) in room.featured.steps" :key="i">{{s}}</li></ol>
      </section>
      <section v-if="room.paired">
       <h3>双端队列 · 协作调度</h3>
       <p>按 A、B、C 入港，港内只能停两箱。试试怎样按 B、A、C 出港？</p>
       <button v-if="!pair" class="primary" :disabled="room.pause||busy" @click="act('team')">加入双人小组</button>
       <p v-else-if="pair.size===1">正在等待另一位同学…</p>
       <template v-else>
        <div class="cargo">
         <div v-for="(lane,i) of [pair.pending,pair.dock,pair.out]" :key="i">
          <small>{{['待入港','队首　·　队尾','已出港'][i]}}</small>
          <b v-for="box in lane" :key="box">{{box}}</b><span v-if="!lane.length">—</span>
         </div>
        </div>
        <p v-if="lost">出港顺序偏离了目标，试试交换岗位。</p>
        <p v-else-if="pair.out.length===3">任务完成！关键一步是哪只箱子从队尾出港？</p>
        <div v-else class="choices">
         <strong>{{pair.index===0?'我是装载员':'我是调度员'}}</strong>
         <button v-if="pair.index===0" :disabled="busy||room.pause||!pair.pending.length||pair.dock.length===2" @click="move('load')">下一箱入港</button>
         <template v-else>
          <button :disabled="busy||room.pause||!pair.dock.length" @click="move('front')">队首出港</button>
          <button :disabled="busy||room.pause||!pair.dock.length" @click="move('rear')">队尾出港</button>
         </template>
        </div>
        <button v-if="lost||pair.out.length===3" :disabled="room.pause||busy" @click="move('restart')">换岗再试</button>
        <p>{{pair.moves.join(' → ')}}</p>
       </template>
      </section>
      <section>
       <h3>我的实验步骤</h3>
       <template v-if="room.mine">
        <p>{{room.mine.title}} · {{room.mine.steps.length}} 步已发给老师</p>
        <button @click="act('withdraw')" :disabled="busy">撤回分享</button>
       </template>
       <template v-else-if="draft&&previewing">
        <ol><li v-for="(s,i) in draft.steps" :key="i">{{s}}</li></ol>
        <p>只有老师可见你的姓名。老师可以将上述步骤匿名展示给全班。</p>
        <div class="choices">
         <button class="primary" :disabled="busy" @click="act('share',{...draft})">同意并分享</button>
         <button @click="previewing=false">取消</button>
        </div>
       </template>
       <button v-else @click="preview">预览本节步骤</button>
      </section>
      <button v-if="!room.pause" class="primary" @click="close">回到教材</button>
     </template>
    </template>
   </main>
  </article>
 </div>
</Teleport>
<Creator v-if="challenge&&room?.featured?.design&&room.featured.id===challenge" :initial="room.featured.design" :chapter="9" @close="challenge=''"/>
</template>
<style scoped>
.course-screen{position:fixed;inset:0;z-index:2147483400;display:grid;place-items:center;background:#020d22a8;overscroll-behavior:contain;padding:12px}
.course-chip{position:fixed;z-index:1800;bottom:12px;left:12px;border:1px solid #e1c791;border-radius:28px;background:#122f5b;color:#fff6dd;box-shadow:0 4px 20px #020d225c;font:600 14px/1.4 sans-serif;padding:8px 16px;cursor:pointer}
.course{width:min(590px,100%);max-height:min(810px,92dvh);background:#fff6e5;color:#16335c;display:flex;flex-direction:column;border:1px solid #d8b570;border-radius:14px;box-shadow:0 16px 60px #020d22a0;overflow:hidden;font:16px/1.6 "Noto Sans SC",sans-serif;overflow-wrap:anywhere;box-sizing:border-box}
.course main{padding:16px clamp(14px,4vw,30px) 26px;overflow:auto;overscroll-behavior:contain}
.course :deep(p){font-size:15px;margin:8px 0 16px}
.course :deep(h3),.course h2{font-family:"Noto Serif SC",serif;line-height:1.35;font-weight:750;font-size:22px;margin:0 0 12px;color:inherit}
.course :deep(button){border:1px solid #193f73;background:#fff9eb;color:#16335c;border-radius:8px;cursor:pointer;font-size:15px;font-weight:600;padding:7px 13px;line-height:1.5;transition:background-color .16s,color .16s}
.course :deep(button:hover:not(:disabled)),.course :deep(button[aria-pressed="true"]),.course :deep(button.primary){color:#fff6e2;background:#163d79}
.course :deep(button:disabled){opacity:.6;cursor:default}
.course :deep([role=alert]){color:#98381a}
.course header{display:flex;gap:8px;padding:18px clamp(14px,4vw,30px);background:radial-gradient(#fff0bf 1px,transparent 1.4px) 15px 8px / 53px 41px,radial-gradient(#99c2de .5px,transparent .8px) 1px 1px /19px 19px,linear-gradient(110deg,#142f59,#1a437c);border-bottom:2px solid #cda468}
.course header button{border-color:#a4b8d4;color:#eef5ff;background:#122f57}
.course header button[aria-pressed=true]{background:#fff6e2;color:#173d74;border-color:#f1c878}
.course header [aria-label=关闭]{margin-left:auto}
.course form{display:grid;gap:7px;padding:1em 0}
.course form input{font:700 28px/1.5 monospace;background:#fffdf7;padding:8px 16px;border:1px solid #8c9fbc;border-radius:8px;letter-spacing:.4em;color:#153b70;margin:0 0 10px;min-width:0;width:100%;box-sizing:border-box}
.course .toolbar,.course .choices{display:flex;gap:9px;align-items:center;flex-wrap:wrap}
.course .toolbar{justify-content:space-between;margin-bottom:16px}
.course .choices+.orb-vote{margin-top:16px}.course section{padding:16px 0;border-top:1px solid #ba995a88}
.course ol{list-style:decimal;padding-left:20px;margin:8px 0;max-height:28vh;overflow:auto}
.cargo{background:linear-gradient(160deg,#102b54,#1b4d83);padding:18px 5px;color:#fff5de;border-radius:10px;display:grid;grid-template-columns:1fr 1fr 1fr;text-align:center;margin:10px 0}
.cargo>div+div{border-left:1px dashed #dfc697}
.cargo small{display:block;margin-bottom:7px}
.cargo b{display:inline-block;width:clamp(20px,6vw,36px);line-height:2;background:linear-gradient(120deg,#fff4cd,#dbb16a);border-radius:4px;box-shadow:inset 0 0 0 2px #fcf0c0,0 4px 0 #a76828;color:#173653;margin:2px}
</style>
