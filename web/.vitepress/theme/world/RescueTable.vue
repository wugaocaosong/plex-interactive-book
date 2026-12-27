<script setup lang="ts">
import {computed,ref,watch} from 'vue'
import {ArrowRight,RotateCcw,CornerUpLeft,Minus,Plus,ChevronRight,ChevronLeft,ClipboardList,BookOpen,Download,Flag,Shuffle,Route,Check,RadioTower} from 'lucide-vue-next'
import {useCommand} from './control'
import {download} from '../learning-store'
import {graph,fleet,ports,kits,supply,waves,routeName,loads,logbook} from './mission'
import './rescue.css'
const {
 journal,ready,warning,message,problem,target,ship,cargo,path,tried,launched,saved,panel,index,state,counts,queue,distressGrid,craft,
 call,located,stock,depart,cost,arrived,site,landing,phase,closed,snapshot,compare,
 choose,locate,move,cycle,pack,send,backtrack,rewind,finish,restart,guidance,readHistory,keep
}=useCommand()
const emit=defineEmits<{back:[]}>()
const coords=[[252,357],[180,170],[411,104],[602,230],[393,247]]
const stars=['','moon','saturn','mars']
const angle=(p:number)=>Math.PI/90*p
const points=(route:number[])=>route.map(i=>coords[i].join(',')).join(' ')
const flight=computed(()=>launched.value?state.value.flights[launched.value-1]:null)

const report=computed(()=>panel.value==='history'?(saved.value[index.value]||snapshot.value):snapshot.value)
const confirm=ref<'end'|'reset'>()
const gauges=computed(()=>[
 ['获救',counts.value.rescued,counts.value.total],
 ['燃料',state.value.remaining,supply],
 ['航次',state.value.flights.length,waves]
] as const)
const actions=['定位船员','规划航线','装舱出发']
const help=()=>{panel.value=panel.value==='manual'?(closed.value?'results':'orders'):'manual'}
const restore=()=>{panel.value=closed.value?'results':'orders';index.value=0}
watch([target,ship,panel],()=>{confirm.value=undefined})
const extraNotes=ref(false)
const quiet=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches
const fuel=computed(()=>Math.max(0,state.value.remaining-(arrived.value?cost.value*2:0)))
const trip=computed(()=>flight.value?points(flight.value.path.concat(flight.value.path.slice(0,-1).reverse())):'')
const slack=(id:number)=>queue.value.find(item=>item.id===id)?.slack??Infinity
const pace=(id:number)=>({ '--pace':Math.max(.8,Math.min(4,1+slack(id)*.4))+'s' })
const loss=computed(()=>compare.value.loss)

const setShip=(n:number)=>{if(state.value.ready[n]===Math.min(...state.value.ready)){ship.value=n;problem.value=false;message.value='已选择'+fleet[n].name+'，限载 '+fleet[n].limit+' 吨。'}}
const finishOrReset=()=>{if(confirm.value==='end')finish();else restart();confirm.value=undefined}
</script>
<template>
<section class="rc-room">
 <div class="rc-heading">
  <h1 id="orbit-title">救援指挥台</h1>
  <span>第 {{depart}} 分钟</span>
  <div class="rc-buttons">
   <button data-ow-history v-if="saved.length" @click="readHistory(0)"><ClipboardList/>战报 {{saved.length}}</button>
   <button @click="help"><BookOpen/>{{panel==='manual'?'返回':'规则'}}</button>
  </div>
 </div>
 <p v-if="warning" role="alert" class="rc-error">{{warning}}</p>
 <div v-if="!ready" class="rc-wait">正在恢复调度现场…</div>
 <template v-else-if="panel==='orders'">
  <section class="rc-top">
   <aside class="rc-targets">
    <h2>求救队列</h2>

    <button v-for="p in queue" :key="p.id" :aria-pressed="p.id===target" :data-select="p.id" @click="choose(p.id)">
     <span>{{ports[p.id]}}<small>{{p.count}} 人</small></span>
     <span><b>{{p.limit}}</b> 分时限</span>
     <small>{{p.slack>=0?'余 '+p.slack+' 分':'已超时'}}</small>
    </button>
    <div class="rc-ship-controls">
     <button v-for="(s,n) in fleet" :key="s.name" :aria-pressed="ship===n" :disabled="state.ready[n]>Math.min(...state.ready)" :data-ship="n" @click="setShip(n)">
      <span>{{s.name}}<small>{{s.limit}} 吨</small></span>
      <small>{{state.ready[n]}} 分{{state.ready[n]>Math.min(...state.ready)?'返航':'可飞'}}</small>
     </button>
    </div>
   </aside>
   <div class="rc-view">
    <svg viewBox="0 0 760 480" class="rc-radar" aria-hidden="true">
     <defs>
      <linearGradient id="rc-gold"><stop stop-color="#8c530c"/><stop offset=".17" stop-color="#f7cf82"/><stop offset=".29" stop-color="#fff0bd"/><stop offset=".42" stop-color="#a36622"/><stop offset=".74" stop-color="#f2d28f"/><stop offset="1" stop-color="#894914"/></linearGradient>
      <linearGradient id="rc-bevel" x2="0" y2="1"><stop stop-color="#603313"/><stop offset=".36" stop-color="#de9d45"/><stop offset=".51" stop-color="#ffe5b1"/><stop offset=".80" stop-color="#c9994b"/><stop offset="1" stop-color="#66451e"/></linearGradient>
      <radialGradient id="rc-blue" cy=".38"><stop stop-color="#305787"/><stop offset="1" stop-color="#081e45"/></radialGradient>
      <clipPath id="rc-dial"><ellipse cx="380" cy="224" rx="353" ry="197"/></clipPath>
     </defs>
     <ellipse cx="380" cy="253" rx="373" ry="219" fill="url(#rc-gold)" stroke="#815320" stroke-width="3"/>
     <ellipse cx="380" cy="249" rx="374" ry="214" fill="none" stroke="#502d11" stroke-width="3"/>
     <ellipse cx="380" cy="240" rx="374" ry="212" fill="none" stroke="#fff1c6" stroke-width="4"/>
     <ellipse cx="380" cy="224" rx="374" ry="216" fill="url(#rc-bevel)" stroke="#8d5723" stroke-width="1.5"/>
     <ellipse cx="380" cy="224" rx="367" ry="209" fill="url(#rc-gold)" stroke="#fff0c4" stroke-width="2"/>
     <ellipse cx="380" cy="224" rx="355" ry="199" fill="url(#rc-blue)" stroke="#925820" stroke-width="5"/>
     <g clip-path="url(#rc-dial)">
       <image href="../paper/midnight.webp" width="760" height="570" opacity=".55" preserveAspectRatio="xMidYMid slice"/>
       <g fill="none" stroke="#c8bf9a">
        <ellipse v-for="i in 7" :key="i" cx="380" cy="224" :rx="48*i" :ry="26.5*i" opacity=".38"/>
        <line v-for="i in 36" :key="i" x1="380" y1="224" :x2="380+351*Math.cos(angle(5*i))" :y2="224+196*Math.sin(angle(5*i))" opacity=".28"/>
        <line v-for="i in 180" :key="i" :x1="380+351*Math.cos(angle(i))" :y1="224+196*Math.sin(angle(i))" :x2="380+(i%5?343:334)*Math.cos(angle(i))" :y2="224+(i%5?190:184)*Math.sin(angle(i))" :stroke-width="i%5?1:2"/>
       </g>
     </g>
     <polyline v-if="path.length>1" :points="points(path)" stroke-width="5" fill="none" stroke="#ffcd60" pathLength="100" stroke-dasharray="4 1.5" class="rc-path"/>
     <g v-for="([a,b,d],i) in graph" :key="i">
       <polyline :points="points([a,b])" :stroke="i===state.blocked?'#fa9a72':'#dbdfff'" :stroke-dasharray="i===state.blocked?'4 7':'7 5'" stroke-width="2.5" />
       <g v-if="i===state.blocked" :transform="'translate('+(coords[a][0]+coords[b][0])/2+' '+(coords[a][1]+coords[b][1])/2+')'">
         <path d="M-35 -9l7 -13 10 6 1 13 -11 6zm48 24 10 -8 10 9 -5 11 -12 -3zm-34 6 5 -5 4 3 -2 8 -5 -1zm44 -31 4 -9 10 1 -2 8 -6 3z" fill="#bc7959" stroke="#ffd597" stroke-width="1.8"/>
         <path d="M-29 -17l9 4m39 31 4 -6" stroke="#693a26" stroke-width="4"/>
       </g>
       <g :transform="'translate('+(coords[a][0]+coords[b][0])/2+' '+(coords[a][1]+coords[b][1])/2+')'">
        <circle r="15" :fill="i===state.blocked?'#8b3919':'#11274b'" :stroke="i===state.blocked?'#ffb681':'#efcd8c'"/>
        <text y="7.5" text-anchor="middle" fill="#fff4dc" font-family="Georgia" font-weight="bold" font-size="22">{{i===state.blocked?'×':d}}</text>
       </g>
     </g>
     <g v-if="flight&&!quiet" :key="launched">
       <animateMotion dur="2.25s" :path="'M'+trip" keyPoints="0;.5;.5;1" keyTimes="0;.36;.64;1" calcMode="linear" rotate="auto" fill="freeze"/>
       <path d="M-16 -6L-113 0L-16 6Z" fill="#f49839" opacity=".75"/>
       <path d="M-20 -4L-75 0L-20 4Z" fill="#fff6bf"/>
       <image href="../voyage/shuttle.png" width="114" height="86" x="-57" y="-43" transform="rotate(24)"/>
     </g>
     <g v-for="n in [0,1]" :key="n" :transform="n?'translate(403 391)':'translate(140 340)'"
        :opacity="!quiet&&flight?.ship===n?0:ship===n?1:.6">
       <circle cx="-39" cy="18" :r="4+fuel*.23" :fill="fuel<8?'#ff754c':'#ffc555'" stroke="#fff2c0" stroke-width="3"/>
       <image href="../voyage/shuttle.png" x="-68" y="-53" width="136" height="106"/>
       <g v-if="n===ship&&arrived" transform="translate(-34 31)">
        <rect v-for="w in craft.limit" :key="w" :x="w*12" y="0" width="9" height="11" :fill="stock.mass<w?'#081936':stock.mass>craft.limit?'#cc4e3d':'#ffd481'" stroke="#fde3a8" rx="1"/>
       </g>
     </g>
    </svg>
    <button v-for="([x,y],i) in coords" :key="i" :data-planet="i" class="rc-planet" :class="{selected:target===i,finished:i>0&&i<4&&!state.waiting[i-1]}" :style="{left:x/7.6+'%',top:y/4.8+'%'}" :aria-label="'航点 '+ports[i]" @click="move(i)">
       <i v-if="stars[i]&&state.waiting[i-1]" class="rc-pulse" :class="{urgent:slack(i)<=2}" :style="pace(i)" aria-hidden="true"/>
       <i v-if="flight?.target===i&&!quiet" class="rc-boarding" :key="launched" aria-hidden="true">
         <i v-for="n in flight.rescued" :key="n" :style="{animationDelay:(.76+n*.05)+'s'}"/>
       </i>
       <span v-if="stars[i]" class="rc-sphere" :style="{backgroundImage:'url(/space/surfaces/2k_'+stars[i]+'.jpg)'}"></span>
       <RadioTower v-else-if="i===4"/><span v-else>✦</span><strong>{{ports[i]}}<Check v-if="i>0&&i<4&&!state.waiting[i-1]"/></strong>
    </button>
   </div>
   <aside class="rc-gauges">
     <div v-for="[name,n,max] of gauges" :key="name">
       <div class="rc-meter">
        <svg viewBox="0 0 100 100" aria-hidden="true">
         <g stroke="#59401c"><line x1="50" y1="8" x2="50" :y2="i%3===0?19:14" v-for="i in 25" :key="i" :transform="'rotate('+(-130+10*i)+' 50 50)'"/></g>
         <path d="M47 50L50 10L53 50L50 63Z" fill="#923419" :transform="'rotate('+(n/max*240-120)+' 50 50)'"/><circle cx="50" cy="50" r="4" fill="#372719"/>
        </svg>
        <b>{{n}}<small> / {{max}}</small></b>
       </div>
       <span>{{name}}</span>
     </div>
   </aside>
  </section>
  <div v-if="state.blocked>=0" class="rc-storm">{{ports[graph[state.blocked][0]]}} ↔ {{ports[graph[state.blocked][1]]}} 断航</div>
  <section class="rc-orders">
    <div class="rc-step">
     <div><small>{{craft.name}}　·　第 {{depart}} 分钟</small><h2>{{actions[phase]}}</h2></div>
     <p>{{site}} · {{state.waiting[target-1]}} 人待救<br/>{{call.limit}} 分钟内抵达</p>
    </div>
    <div v-if="!located" class="rc-hash">
      <div>
       <b>查找信标 {{call.code}}</b>
       <span>{{call.code}} % 5 = {{call.code%5}}</span>
      </div>
      <button v-for="(v,n) in distressGrid" :key="n" :data-slot="n" :disabled="tried.includes(n)" @click="locate(n)">
       <b>{{tried.includes(n)?v?.code:'?'}}</b><small>{{n}} 号位</small>
      </button>
    </div>
    <div v-else-if="!arrived" class="rc-route">
      <div><b>{{routeName(path)}} → ？</b><span>点选航点，数字为单程用时。</span></div>
      <div><button v-for="n in [1,2,3,4]" :key="n" @click="move(n)" :data-waypoint="n">{{ports[n]}}</button><button @click="cycle" data-ow-shortest><Route/>最短路</button></div>
    </div>
    <div v-else class="rc-cargo">
     <div class="rc-waybill">
       <span>{{routeName(path)}}　<em :class="{over:landing>call.limit}">{{landing}} 分抵达</em>　往返 {{cost*2}} 格</span>
       <button @click="cycle">换线</button><button @click="move(0)">重绘</button>
     </div>
     <div class="rc-crates">
      <div v-for="(k,i) in kits" :key="k.name">
       <small>{{k.name}}　余 {{state.stock[i]-cargo[i]}}</small>
       <span>{{k.weight}} 吨 · {{k.seats}} 座</span>
       <div><button :disabled="!cargo[i]" :aria-label="'卸下'+k.name" @click="pack(i,-1)"><Minus/></button>
       <strong>{{cargo[i]}}</strong>
       <button :disabled="cargo[i]>=state.stock[i]" :aria-label="'装入'+k.name" :data-load="i" @click="pack(i,1)"><Plus/></button></div>
      </div>
     </div>
    </div>
    <div v-if="arrived&&located" class="rc-ready">
      <b :class="{over:stock.mass>craft.limit}">{{stock.mass}} / {{craft.limit}} 吨</b><span>载客 {{stock.seats}} 人</span>
      <button @click="send" class="ow-go" data-ow-send>出发 <ArrowRight/></button>
    </div>
    <div v-else class="rc-tip">
      <span>{{located?'选择路线':'线性探测'}}</span>
      <p>{{located?'往返都要消耗燃料。':'冲突时向右查找，末尾回到 0。'}}</p>
    </div>
  </section>
  <footer class="rc-foot">
    <div role="status" :class="{over:problem}">{{message}}</div>
    <div class="rc-buttons">
      <button @click="backtrack" :disabled="!state.flights.length" data-ow-undo><CornerUpLeft/>回溯</button>
      <button @click="guidance" data-ow-hint>搜索建议</button>
      <button @click="confirm='end'" :disabled="!state.flights.length"><Flag/>结算</button>
      <button @click="confirm='reset'" aria-label="重新开始调度"><RotateCcw/></button>
    </div>
  </footer>
  <aside class="rc-confirm" v-if="confirm">
    <p>{{confirm==='end'?'提前结束救援，查看本次调度报告？':'重新开始会替换当前调度草稿，已保存的战报会保留。'}}</p>
    <button @click="confirm=undefined">继续调度</button><button class="ow-go" @click="finishOrReset">{{confirm==='end'?'结束并结算':'重新开始'}}</button>
  </aside>
 </template>
 <article class="rc-brief" v-else-if="panel==='manual'">
   <h2>三颗星，二十二位船员</h2>
   <p>从返航湾派出两艘飞船。最多执行四次往返，先争取救回所有人，再比较用时与耗油。</p>
   <ol>
    <li><b>优先队列。</b> 按「抵达时限 − 最早出发时间 − 最短航程」排列，余量最小的优先。同余量先救人多的星球。可以自由改派。</li>
    <li><b>两艘船可以同时出发。</b> 每次调度最早空闲的飞船，时钟相同时任选一艘。白隼最多载 4 吨，金燕 5 吨。船回港后可以再出发。</li>
    <li><b>哈希寻人。</b> 每颗求救星有一份信标名册。用信标编号除以 5 的余数作为起点。如果找到的是另一份名册，就向右逐一查找，越过 4 后回到 0。</li>
    <li><b>航线。</b> 星图上边的数字表示航程，每段耗时几分钟就消耗几格燃料。往返按同一路径计费，途经星球不停靠。时限只约束抵达时刻。首航后，风暴切断下一紧急目标的一条航线，请重新规划。</li>
    <li><b>背包决策。</b> 装入整件救生舱，不可拆分。舱体在返航后交给避难所，不能重复用。座位不够时可再派一艘船。余座不折算为额外营救人数。</li>
    <li><b>回溯。</b> 若发现死路，撤销上一航次，燃料、库存、时钟和航线一起恢复。也可以点「搜索建议」查看从当前状态出发的可行方案。</li>
   </ol>
   <button class="ow-go" @click="restore">返回现场<ArrowRight/></button>
 </article>
 <article v-else class="rc-summary">
  <header>
    <div><h2>{{report.complete?'全员归航':'返航日志'}}</h2><p>第 {{report.seed+1}} 组　·　{{report.summary}}</p></div>
    <button @click="download('星际救援-'+report.at+'.txt',logbook(report),'text/plain;charset=utf-8')"><Download/>导出战报</button>
  </header>
  <p class="rc-stamp">投放 {{report.used}} 吨　·　座位利用率 {{report.capacity?Math.round(report.rescued*100/report.capacity):0}}%　·　需复查 {{report.errors}} 次</p>
  <div class="rc-report-row">
   <div>
    <h3>飞行记录</h3>
    <ol><li v-for="(f,i) in report.flights" :key="i">
      <strong>{{fleet[f.ship].name}} · {{routeName(f.path)}}</strong>
      <p>{{loads(f.cargo)}}，救回 {{f.rescued}} 人。</p>
      <small>{{f.depart}} 分出发　{{f.arrival}} 分抵达　{{f.returnAt}} 分返航　耗油 {{f.fuel}} 格</small>
    </li></ol>
    <details><summary>每次调度与失误</summary><p v-for="(d,i) in report.decisions" :key="i">{{d}}</p></details>
   </div>
   <div v-if="panel==='results'">
    <h3>同题策略比较</h3>
    <table><thead><tr><th>调度方式</th><th>获救</th><th>耗时</th><th>燃料</th><th>吨位</th></tr></thead>
     <tbody><tr v-for="(r,i) in compare.rows" :key="r.name" :class="{show:i===index}">
      <td><button @click="index=i">{{r.name}}</button></td><td>{{r.rescued}} 人</td><td>{{r.minutes}} 分</td><td>{{r.fuel}} 格</td><td>{{r.used}} 吨</td>
     </tr></tbody>
    </table>
    <div v-if="loss" class="rc-loss" data-ow-turning>
      <b>{{loss.old?'第 '+(loss.i+1)+' 航次':'提前收队'}} · {{loss.loss}}</b>
      <p v-if="loss.old">{{fleet[loss.old.ship].name}}飞往{{ports[loss.old.target]}}，{{loads(loss.old.cargo)}}。</p>
      <p v-if="loss.alternative">可选{{fleet[loss.alternative.ship].name}}，{{routeName(loss.alternative.path)}}，{{loads(loss.alternative.cargo)}}。</p>
      <button @click="rewind(loss.i)" data-ow-retry>从第 {{loss.i+1}} 航次重试 <CornerUpLeft/></button>
    </div>
    <p v-else>获救人数、用时与耗油均达到最短路搜索的最优结果。</p>
    <details><summary>策略说明</summary><p>两种优先策略尽量装足当前目标所需座位。回溯搜索比较 {{compare.explored.toLocaleString()}} 个最短路调度状态，依次比较人数、时间和燃料。</p></details>
    <div class="rc-plan"><p v-for="(f,i) in compare.rows[index].plan" :key="i">{{i+1}}. {{fleet[f.ship].name}} · {{routeName(f.path)}} · {{loads(f.cargo)}}</p></div>
   </div>
   <div v-else>
    <h3>往期报告　{{index+1}} / {{saved.length}}</h3>
    <p>{{new Date(report.at).toLocaleString()}}</p>
    <p>{{report.notes||'暂未记录解释。'}}</p>
    <div class="rc-buttons">
     <button :disabled="!index" @click="index--"><ChevronLeft/>较新</button>
     <button :disabled="index>=saved.length-1" @click="index++">较早<ChevronRight/></button>
    </div>
   </div>
  </div>
  <div class="rc-input" v-if="panel==='results'"><textarea v-model="journal.notes" maxlength="800" placeholder="如果只能再飞一次，你会先接哪一批船员？为什么？" aria-label="调度说明" @input="extraNotes=false" @change="keep"/><button @click="keep().then(()=>extraNotes=!warning)">{{extraNotes?'已保存':'保存解释'}}</button></div>
  <footer class="rc-buttons" v-if="panel==='results'">
    <button v-if="journal.orders.length" @click="backtrack" data-ow-undo><CornerUpLeft/>回溯再试</button>
    <button @click="restart()"><RotateCcw/>重做本组</button>
    <button @click="restart(true)"><Shuffle/>更换星情</button>
    <button class="ow-go" @click="emit('back')">返回星图</button>
  </footer>
  <button v-else class="ow-go" @click="restore">返回调度台</button>
 </article>
</section>
</template>
