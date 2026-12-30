<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import { ChevronLeft,ChevronRight,ArrowUpRight,RefreshCw,Orbit,Link2,Check,X } from 'lucide-vue-next'
import { readGrowth,empty,sites,type Site,type Work } from './growth-log'
import LittleE from './LittleE.vue'
import type {Mood} from './little-e'

const props=defineProps<{bookOnly?:boolean;pid:string;bound:string[];roots:Record<string,string>}>()
const emit=defineEmits<{plex:[];account:[site:'link'|'omnia']}>()
const worlds={
  book:{name:'星轨书库',sprite:'0 0',x:17,y:78,sx:27,sy:61,intro:'完成章节测验、实验或保存一条正文笔记，回来就能在这里找到它。'},
  omnia:{name:'Omnia 万象志',sprite:'100% 100%',x:19,y:21,sx:50,sy:31,intro:'在万象志中保存一份观察笔记或探究报告。'},
  plex:{name:'PLEX 编程星系',sprite:'0 100%',x:65,y:79,sx:60,sy:58,intro:'提交一道练习或试炼题，回到这里查看自己的作答。'},
  link:{name:'LINK 星系',sprite:'100% 0',x:77,y:17,sx:86,sy:49,intro:'完成一次模拟课堂，或写下训练日志，回来看自己的课堂经历。'}
}
const shelf=shallowRef(empty()),selected=ref<Site>('book'),index=ref(0)
const errors=ref<Site[]>([]),localError=ref(false),message=ref(''),loading=ref(true)
const mood=ref<Mood>('wave'),side=ref(1),position=ref([14,53])
const total=computed(()=>sites.reduce((n,k)=>n+shelf.value[k].length,0))
const rows=computed(()=>shelf.value[selected.value])
const item=computed(()=>rows.value[index.value] as Work|undefined)
const missing=(k:Site)=>!props.bookOnly&&(k==='link'||k==='omnia')&&!props.bound.includes(k)
const main=computed(()=>worlds[selected.value])
const links=computed(()=>sites.slice(1).map((site,i)=>{
  const a=worlds[sites[i]],b=worlds[site],dx=(b.sx-a.sx)*.52
  return {site,path:'M'+a.sx+' '+a.sy+' C'+(a.sx+dx)+' '+a.sy+' '+(b.sx-dx)+' '+b.sy+' '+b.sx+' '+b.sy}
}))
let timer=0,active:AbortController|undefined
function act(state:Mood,ms:number){
  clearTimeout(timer);mood.value=state
  timer=window.setTimeout(()=>mood.value='idle',ms)
}
const delivery=ref<Site>()
let landing=0
function select(k:Site,n=0,award=false){
  delivery.value=award?k:undefined
  if(award)landing++
  const {sx,sy}=worlds[k],x=sx-11
  side.value=x>=position.value[0]?1:-1
  position.value=[x,sy-5]
  selected.value=k;index.value=n
  clearTimeout(timer);mood.value='fly'
  timer=window.setTimeout(()=>{side.value=1;act(award?'catch':'point',award?1400:1550)},740)
}
function step(delta:number){select(selected.value,(index.value+rows.value.length+delta)%rows.value.length)}
const jump=computed(()=>{
  const k=selected.value
  if(props.bookOnly&&k!=='book')return props.roots[k]||''
  if(missing(k))return ''
  if(k==='book')return item.value?.section?'/read/'+item.value.section:'/library/'
  return props.roots[k]+(k==='link'?(item.value?'/ai-review':'/dashboard'):'/')
})
function bind(){const k=selected.value;if(k==='link'||k==='omnia')emit('account',k)}
const date=(t:number)=>new Date(t).toLocaleString('zh-CN',{year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})
const store='pulian:'+props.pid+':'
const recent=ref<Site[]>([])
let started=false
async function update(){
  active?.abort()
  const request=active=new AbortController()
  loading.value=true;message.value=''
  try{
    const next=await readGrowth(props.pid,request.signal)
    if(request.signal.aborted)return
    const old=item.value?.id
    shelf.value=next.shelf;errors.value=next.errors;localError.value=next.localError
    const arrivals:Site[]=[]
    const sorted=[...sites].sort((a,b)=>(shelf.value[b][0]?.at||0)-(shelf.value[a][0]?.at||0))
    for(const k of sorted){
      if(missing(k)||errors.value.includes(k)||(k==='book'&&localError.value))continue
      const key=store+'seen:'+k,latest=shelf.value[k][0]
      try{
        const last=localStorage.getItem(key)
        if(latest&&last!==null&&latest.at>Number(last))arrivals.push(k)
        localStorage.setItem(key,String(latest?.at||0))
      }catch{}
    }
    if(arrivals.length){
      recent.value=arrivals
      if(draft.value||currentGroup.value)index.value=Math.max(0,rows.value.findIndex(r=>r.id===old))
      else select(arrivals[0],0,true)
    }
    else if(!started)select(sorted[0])
    else index.value=Math.max(0,rows.value.findIndex(r=>r.id===old))
    started=true
  }catch(e){
    if(!request.signal.aborted){
      shelf.value=empty();errors.value=[...sites]
      message.value=e instanceof Error?e.message:'暂时无法载入记录'
    }
  }finally{if(!request.signal.aborted)loading.value=false}
}

// A constellation is an explicit collection of references, never inferred from dates.
// The only locally stored fields are its user-chosen name and opaque record IDs.
type SetOfWorks={name:string;keys:Partial<Record<Site,string>>}
const groups=ref<SetOfWorks[]>([]),draft=ref<SetOfWorks>(),shown=ref(-1),saveError=ref('')
const currentGroup=computed(()=>draft.value||groups.value[shown.value])
function loadGroups(){
  try{
    const v=JSON.parse(localStorage.getItem(store+'sets')||'[]')
    if(Array.isArray(v))groups.value=v.filter(x=>x?.keys&&typeof x.name==='string')
  }catch{}
}
const points=computed(()=>sites.filter(k=>currentGroup.value?.keys[k]&&shelf.value[k].some(r=>r.id===currentGroup.value!.keys[k])))
const path=computed(()=>points.value.map(k=>worlds[k].sx+','+worlds[k].sy).join(' '))
function showGroup(i:number){
  draft.value=undefined;shown.value=i;saveError.value=''
  if(i>=0&&points.value.length)visit(points.value[0])
}
function visit(k:Site){
  const key=currentGroup.value?.keys[k]
  select(k,Math.max(0,shelf.value[k].findIndex(r=>r.id===key)))
}
function include(){
  if(!item.value)return
  if(!draft.value){shown.value=-1;draft.value={name:'',keys:{}}}
  const keys=draft.value.keys,k=selected.value
  if(keys[k]===item.value.id)delete keys[k];else keys[k]=item.value.id
}
function save(remove=false){
  const next=groups.value.slice()
  if(remove)next.splice(shown.value,1)
  else{
    if(!draft.value?.name.trim()||points.value.length<2)return
    next.push({name:draft.value.name.trim(),keys:{...draft.value.keys}})
  }
  try{localStorage.setItem(store+'sets',JSON.stringify(next))}
  catch{saveError.value='本机空间不足，未保存';return}
  groups.value=next;showGroup(remove?-1:next.length-1)
  if(!remove)act('catch',2000)
}
function refresh(){if(!document.hidden&&!loading.value)void update()}
onMounted(()=>{loadGroups();void update();window.addEventListener('focus',refresh);window.addEventListener('pageshow',refresh)})
onBeforeUnmount(()=>{clearTimeout(timer);active?.abort();window.removeEventListener('focus',refresh);window.removeEventListener('pageshow',refresh)})
</script>
<template>
  <div class="growth">
    <div class="chart">
      <svg class="threads" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path v-for="l in links" :key="l.site" :d="l.path" stroke="#c8d9f080" stroke-dasharray="3 8"/>
        <polyline v-if="points.length>1" :points="path" stroke="#ffda95" stroke-width="2"/>
      </svg>
      <template v-for="k in sites" :key="k">
        <button class="globe" :class="k" :style="{left:worlds[k].x+'%',top:worlds[k].y+'%'}" @click="visit(k)">
          <i :style="{backgroundPosition:worlds[k].sprite}"/><strong>{{ worlds[k].name }}</strong>
        </button>
        <button class="node" :aria-label="worlds[k].name+' · '+shelf[k].length+' 条记录'" :aria-pressed="selected===k"
          :data-world="k" :style="{left:worlds[k].sx+'%',top:worlds[k].sy+'%'}" @click="visit(k)"
          :class="{lit:shelf[k].length,picked:points.includes(k),fresh:recent.includes(k)}"><i/></button>
      </template>
      <span v-if="delivery" :key="landing" aria-hidden="true" class="delivery"
        :style="{'--fromX':main.x+'%','--fromY':main.y+'%','--toX':main.sx+'%','--toY':main.sy+'%'}"
        @animationend="delivery=undefined">✦</span>
      <button class="companion" aria-label="小 E，挥挥手" @click="act('wave',1400)" :style="{left:position[0]+'%',top:position[1]+'%'}">
        <LittleE :mood="mood" :side="side"/>
      </button>
    </div>
    <div class="summary"><span>✦　{{ total }} 条近期记录</span>
      <select v-if="groups.length&&!draft" aria-label="我的星座" :value="shown" @change="showGroup(Number(($event.target as HTMLSelectElement).value))">
        <option value="-1">全部星系</option><option v-for="(g,i) in groups" :key="i" :value="i">{{ g.name }}</option>
      </select>
    </div>
    <aside aria-live="polite">
      <div class="row head"><span>✦　{{ main.name }}</span><button @click="update" class="refresh" aria-label="刷新记录" :disabled="loading"><RefreshCw :size="17"/></button></div>
      <div v-if="loading&&!total" class="blank">正在读取你的记录…</div>
      <template v-else>
        <div v-if="message||errors.includes(selected)||selected==='book'&&localError" role="alert">{{message||'部分记录暂时无法读取，请稍后刷新。'}}</div>
        <div v-if="bookOnly&&selected!=='book'" class="blank"><Orbit :size="44"/><h2>{{main.name}}</h2><p>该星系的学习记录保存在原站，尚未关联到书库账号。</p></div>
        <template v-else-if="item">
          <div class="row pager"><span>{{item.kind}}</span><div>
            <button aria-label="上一条" :disabled="rows.length<2" @click="step(-1)"><ChevronLeft/></button>
            {{ index+1 }} / {{ rows.length }}
            <button aria-label="下一条" :disabled="rows.length<2" @click="step(1)"><ChevronRight/></button>
          </div></div>
          <h2>{{item.title}}</h2>
          <time>{{date(item.at)}}{{typeof item.outcome==='boolean'?(item.outcome?'　·　已通过':'　·　待复习'):''}}</time>
          <pre v-if="item.body&&item.body!==item.title">{{item.body}}</pre>
        </template>
        <template v-else-if="!message">
          <div class="blank"><Orbit :size="48" stroke-width="1"/><h2>{{missing(selected)?'关联学习档案':errors.includes(selected)?'暂时无法同步':'等待第一颗星'}}</h2>
            <p>{{missing(selected)?'验证原账号后，就能查看这个星系的学习记录。':main.intro}}</p>
          </div>
        </template>
        <p v-if="bookOnly&&selected==='book'">显示当前账号保存在此浏览器中的书库记录。</p>
        <button class="go" v-if="bookOnly&&selected==='plex'" @click="emit('plex')">进入 PLEX <ArrowUpRight :size="20"/></button>
        <a v-else-if="jump" class="go" :href="jump">{{item?'回到':'进入'}}{{main.name}} <ArrowUpRight :size="20"/></a>
        <button class="go" v-else @click="bind">关联账号</button>
        <button v-if="!bookOnly&&item&&shown<0" class="add" @click="include"><Link2 :size="17"/>{{!draft?'连成星座':draft.keys[selected]===item.id?'移出这条记录':'选入这条记录'}}</button>
        <div class="sets" v-if="currentGroup">
          <template v-if="draft">
            <p>每个星系可选一条作品，至少选两个星系。星座保存在本机。</p>
            <input v-model="draft.name" maxlength="22" aria-label="星座名称" placeholder="给星座取个名字"/>
            <div class="row"><button :disabled="!draft.name.trim()||points.length<2" @click="save()"><Check :size="16"/> 保存 · {{ points.length }}</button><button @click="showGroup(-1)"><X :size="16"/>取消</button></div>
          </template>
          <template v-else>
            <div class="row"><b>{{ currentGroup.name }}</b><button @click="showGroup(-1)">退出星座</button></div>
            <button v-for="k in points" :key="k" @click="visit(k)">{{worlds[k].name}} ↗</button>
            <p v-if="points.length<Object.keys(currentGroup.keys).length">部分作品已不在近期记录中。</p>
            <button @click="save(true)">解除连线</button>
          </template>
          <p v-if="saveError">{{saveError}}</p>
        </div>
      </template>
    </aside>
  </div>
</template>
<style scoped src="./growth-map.css"></style>
