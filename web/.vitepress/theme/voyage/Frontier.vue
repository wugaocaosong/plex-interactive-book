<script setup lang="ts">
import {computed} from 'vue'
import type {StageProps,StageStep} from './contract'
import {initFrontier,doorTrial,doorStep,landStep,landMessages,scanData,scanStep,teleStep,packet,ringData,ringStep,stations,graphData,graphStep,dockData,dockStep,type Dock} from './frontier'
import './frontier.css'
const props=defineProps<StageProps>()
const emit=defineEmits<{step:[step:StageStep]}>()
const s=computed(()=>props.state??initFrontier(props.chapter,props.seed))
function play(key:string,num=0,id=''){
  const v=s.value
  switch(props.chapter){
    case 0:emit('step',doorStep(v,props.seed,key,num)); break
    case 1:emit('step',landStep(v,key,num)); break
    case 2:emit('step',scanStep(v,props.seed,key,num)); break
    case 3:emit('step',teleStep(v,key,num)); break
    case 4:emit('step',ringStep(v,key,num)); break
    case 9:emit('step',graphStep(v,key,num)); break
    case 12:emit('step',dockStep(v,key,num,id))
  }
}
const values=(event:Event)=>Number((event.target as HTMLInputElement).value)
const turn=computed(()=>doorTrial(s.value.n,props.seed,s.value.start,s.value.pick))
const height=computed(()=>s.value.trail.at(-1)??s.value.h)
const policies=[['plain','每步固定'],['early','余量不足时停'],['safe','只走剩余量']]
const survey=computed(()=>scanData(s.value,props.seed))
const pair=computed(()=>survey.value.checks[Math.min(s.value.tick,survey.value.pairs)-1]??[])
const bar=(n:number)=>100*Math.min(n,s.value.tick)/Math.max(1,s.value.tick>0?survey.value.last:n)+'%'
const packetInfo=computed(()=>packet(s.value))
const ring=computed(()=>ringData(s.value))
const rope=computed(()=>s.value.tick%s.value.k===s.value.k-1&&!ring.value.finished)
const seatX=(i:number)=>320+245*Math.sin(2*Math.PI*(i-1)/s.value.n)
const seatY=(i:number)=>181-118*Math.cos(2*Math.PI*(i-1)/s.value.n)
const links=computed(()=>graphData(s.value))
const vertices=[[71,231],[172,83],[221,276],[325,128],[454,229],[522,63],[412,324],[659,206]]
const stepOrder=computed(()=>links.value.best.order.slice(0,s.value.cursor))
function routeActive(a:number,b:number){
  const p=links.value.path
  return p.includes(a)&&p.includes(b)&&Math.abs(p.indexOf(a)-p.indexOf(b))===1
}
const routeName=(path:number[])=>path.map(n=>stations[n].name).join(' → ')||'失联'
function orbit(a:number,b:number){
  const [x,y]=vertices[a], [u,v]=vertices[b]
  return 'M'+x+' '+y+' L'+u+' '+v
}
const docks=computed(()=>dockData(s.value))
const shipNodes=computed<Dock[]>(()=>s.value.nodes)
// Span is proportional to the number of cargo pieces; 8 independent columns.
function boxX(d:Dock){
  let first=0
  for(let index=1;index<d.id.length;index++)if(d.id[index]==='R')first+=shipNodes.value.find(n=>n.id===d.id.slice(0,index))!.cut
  return first*86 + d.data.length*43 + 6
}
const boxY=(d:Dock)=>28+(d.id.length-1)*49
function parentOf(d:Dock){return shipNodes.value.find(n=>n.id===d.id.slice(0,-1))!}
const vertical=computed(()=>Math.max(210,(docks.value.height+1)*49+10))
const available=computed(()=>shipNodes.value.filter(n=>n.cut&&!docks.value.done(n)&&shipNodes.value.filter(a=>a.id.slice(0,-1)===n.id).every(a=>docks.value.done(a))))
</script>

<template>
<div class="frontier" :class="'fr-ch'+chapter">
  <svg aria-hidden="true" class="fr-palette" width="0" height="0" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="fr-brass">
        <stop stop-color="#73401a"/><stop offset=".06" stop-color="#d89c50"/><stop offset=".19" stop-color="#fff1be"/>
        <stop offset=".4" stop-color="#b77426"/><stop offset=".72" stop-color="#ffd996"/><stop offset="1" stop-color="#895122"/>
      </linearGradient>
      <linearGradient id="fr-lacquer" x2=".35" y2="1">
        <stop stop-color="#38568b"/><stop offset=".33" stop-color="#183e73"/><stop offset="1" stop-color="#071937"/>
      </linearGradient>
      <linearGradient id="fr-ivory" x2=".9" y2=".3">
        <stop stop-color="#ab835c"/><stop offset=".23" stop-color="#fff3d5"/><stop offset=".46" stop-color="#fff8e6"/>
        <stop offset=".82" stop-color="#dfc395"/><stop offset="1" stop-color="#988564"/>
      </linearGradient>
      <radialGradient id="fr-glass" cx=".37" cy=".22" r=".68">
        <stop stop-color="#a7c5df"/><stop offset=".3" stop-color="#355985"/>
        <stop offset=".73" stop-color="#132d54"/><stop offset="1" stop-color="#06162f"/>
      </radialGradient>
      <g id="fr-rose">
        <path v-for="n in 8" :key="n" d="M-10 -9L0 -76 10 -9Z" :transform="'rotate('+n*45+')'" fill="#fbdfac"/>
        <path v-for="n in 8" :key="'k'+n" d="M0 0V-76L10 -9Z" :transform="'rotate('+n*45+')'" fill="#bc802c"/>
        <circle r="15" stroke="#ffdc8a" stroke-width="3" fill="url(#fr-brass)"/>
      </g>
      <g id="fr-dial">
        <ellipse rx="270" ry="274" cy="34" fill="#634320"/>
        <ellipse rx="270" ry="270" cy="32" fill="url(#fr-brass)"/>
        <ellipse rx="267" ry="269" cy="24" fill="#112856"/>
        <g v-for="n in 27" :key="n" :transform="'translate('+((n-14)*19)+' '+(Math.sqrt(267**2-((n-14)*19)**2)+9)+')'">
          <path d="M-10 -3L0 16 10 -3Z" fill="#e6ae62" stroke="#fff2d1" stroke-width="2"/>
        </g>
        <circle r="267" fill="url(#fr-ivory)" stroke="url(#fr-brass)" stroke-width="12"/>
        <circle r="255" fill="none" stroke="#89602d" stroke-width="1.5"/>
        <circle r="242" stroke="#203d6b" fill="none" stroke-width="13" stroke-dasharray="1.5 9.06"/>
        <circle r="216" fill="url(#fr-lacquer)" stroke="url(#fr-brass)" stroke-width="9"/>
        <circle v-for="n in 6" :key="n" :r="n*35" stroke="#d2b884" stroke-opacity=".55" fill="none"/>
        <path v-for="n in 24" :key="'dial'+n" :transform="'rotate('+n*15+')'" d="M0 -208V0" stroke="#f8cb75" :opacity="n%3?.4:1"/>
        <use href="#fr-rose"/>
      </g>
    </defs>
  </svg>

  <template v-if="chapter===0">
    <div class="fr-copy">
      <h2>三门问题</h2><h3>换门的胜算</h3>
      <p>主持人知道车的位置，<br>打开 {{s.n-2}} 扇有羊的门，<br>每次都允许换门。</p>
      <div class="fr-row"><button v-for="n in [3,10,100]" :key="n" :aria-pressed="s.n===n" @click="play('size',n)">{{n}} 门</button></div>
      <div class="fr-score">
        <div class="fr-read">同局对照 <strong>{{s.trial.toLocaleString()}} 局</strong></div>
        <div v-for="(v,i) in [s.trial-s.swapWins,s.swapWins]" :key="i" class="fr-result">
          <div class="fr-read"><span>{{i?'换门':'保留'}}</span><b>{{v}} 次 · {{s.trial?(v*100/s.trial).toFixed(1)+'%':'—'}}</b></div>
          <div class="fr-bar"><i :style="{width:v*100/(s.trial||1)+'%'}"></i></div>
        </div>
      </div>
    </div>
    <div class="fr-stage">
      <div class="fr-doors" :class="'fr-n'+s.n">
        <button v-for="i in Number(s.n)" :key="i" :class="{marked:s.pick===i-1,other:s.pick>=0&&i-1===turn.other,open:s.pick>=0&&(s.choice||i-1!==turn.other&&i-1!==s.pick),prize:s.choice&&turn.prize===i-1}"
          :disabled="s.pick>=0" :data-voyage-act="'door-'+(i-1)" @click="play('pick',i-1)" :aria-label="i+' 号门'">
          <span class="fr-treasure"></span><span class="fr-leaf"></span><span class="fr-leaf fr-right"></span>
          <b>{{i}}</b>
        </button>
      </div>
    </div>
    <div class="fr-console">
      <div class="fr-caption">
        <strong>{{s.pick<0?'哪扇门后有汽车？':!s.choice?'坚持初选，还是换门？':'长期来看，哪种策略更好？'}}</strong>
        <small>{{s.pick<0?'每扇门藏有汽车的概率相同。':!s.choice?'你先选了 '+(s.pick+1)+' 号。':'同一局复盘　保留'+(turn.stay?'获胜':'落空')+' · 换门'+(turn.stay?'落空':'获胜')}}</small>
      </div>
      <div class="fr-controls">
        <div class="fr-row" v-if="s.pick<0">
          <template v-if="s.n===3"><button v-for="i in 3" :key="i" @click="play('pick',i-1)">{{i}} 号门</button></template>
          <span v-else>请直接点击图中的门。</span>
        </div>
        <div v-else-if="!s.choice" class="fr-row">
          <button data-voyage-act="door-stay" @click="play('stay')">保留 {{s.pick+1}} 号</button>
          <button class="prime" data-voyage-act="door-swap" @click="play('swap')">换到 {{turn.other+1}} 号</button>
        </div>
        <div class="fr-row" v-else>
          <button :aria-pressed="s.guess==='stay'" @click="play('guess',0)">保留</button>
          <button :aria-pressed="s.guess==='swap'" @click="play('guess',1)">换门</button>
          <button class="prime" data-voyage-act="door-batch" :disabled="!s.guess" @click="play('batch')">复演 1,000 局</button>
          <button data-voyage-act="door-again" @click="play('again')">再来一局</button>
        </div>
      </div>
    </div>
  </template>

  <template v-else-if="chapter===1">
    <div class="fr-copy">
      <h2>最后八米</h2><h3>月面着陆</h3>
      <p>当高度小于步长，<br>怎样才能安全着陆？</p>
      <div class="fr-score">
        <label class="fr-read">起始高度 <input min="0" max="12" type="range" :value="s.h" @change="play('height',values($event))"><b>{{s.h}} m</b></label>
        <label class="fr-read">下降步长 <input min="0" max="6" type="range" :value="s.d" @change="play('stepSize',values($event))"><b>{{s.d}} m</b></label>
        <label class="fr-check"><input type="checkbox" data-voyage-act="land-guard" :checked="s.guard" @change="play('guard')"> 拒绝非正步长</label>
      </div>
    </div>
    <div class="fr-stage">
      <svg class="fr-map fr-lunar" viewBox="0 0 740 412" role="img" :aria-label="'着陆器当前高度 '+height+' 米'">
        <defs>
          <radialGradient id="fr-fire" cy="0" r="1">
            <stop stop-color="#fff"/><stop offset=".35" stop-color="#ffd773"/><stop offset="1" stop-color="#e98834" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <g class="fr-cast">
          <use href="#fr-dial" transform="translate(333 322) scale(1.11 .28)"/>
          <g v-for="x in [103,558]" :key="x" :transform="'translate('+x+' 296)'">
            <ellipse rx="19" ry="6" fill="#102d58" stroke="#d4a35a" stroke-width="4"/>
            <rect x="-6" y="-56" width="12" height="55" fill="url(#fr-brass)"/>
            <path d="M-7 -22H7M-7 -37H7" stroke="#17335c" stroke-width="11"/>
            <circle cy="-61" r="10" fill="#fcab43" stroke="#ffebcc" stroke-width="4"/>
          </g>
        </g>
        <g class="fr-cast">
          <path d="M595 368V67L632 27 669 67V368Z" fill="url(#fr-ivory)" stroke="url(#fr-brass)" stroke-width="6"/>
          <path d="M604 358V73L632 42 660 73V358Z" fill="#fff5df" stroke="#815223"/>
          <circle cx="632" cy="62" r="9" fill="url(#fr-brass)"/>
          <path d="M578 360H686L702 376H562Z" fill="url(#fr-lacquer)" stroke="#deb476" stroke-width="4"/>
          <g v-for="i in 13" :key="i">
            <path :d="'M605 '+(322-(i-1)*16)+'h'+((i-1)%3?14:24)" stroke="#173464" stroke-width="2"/>
            <text v-if="!((i-1)%3)" x="654" :y="329-(i-1)*16" text-anchor="end">{{i-1}}</text>
          </g>
        </g>
        <g class="fr-lander" :style="{ transform:'translateY('+(322-Math.max(height,-2)*16)+'px)' }">
          <path d="M475 -20H561L594 0 561 20H475Z" fill="url(#fr-lacquer)" stroke="#f5c66d" stroke-width="3"/>
          <text class="fr-cream" x="526" y="7" text-anchor="middle">{{height}} m</text>
        </g>
        <ellipse cx="330" cy="322" :rx="126-Math.max(height,0)*4" ry="25" fill="#181735" :opacity=".5-Math.max(height,0)*.027"/>
        <g class="fr-lander" :style="{ transform:'translate(330px,'+(322-Math.max(height,-2)*16)+'px) rotate('+(height<0?16:0)+'deg)' }">
          <g :transform="'scale('+(1.12-Math.max(0,height-7)*.076)+')'">
            <g v-if="height>0">
              <path class="fr-burn" d="M-23 -11Q-18 15 0 50Q18 15 23 -11Z" fill="url(#fr-fire)"/>
              <path d="M-12 -11Q-10 7 0 27Q10 7 12 -11Z" fill="#fff7c6"/>
            </g>
            <path d="M-25 -31L-36 -11H36L25 -31Z" fill="url(#fr-lacquer)" stroke="#deb474" stroke-width="4"/>
            <g v-for="n in [1,-1]" :key="n" :transform="'scale('+n+' 1)'">
              <path d="M49 -63L107 -7H79L35 -44Z" stroke="#23395a" stroke-width="3" fill="url(#fr-brass)"/>
              <path d="M61 -42L87 -10" stroke="#fff0ce" stroke-width="5"/>
              <path d="M103 -15L95 -2M50 -35L89 -8" stroke="#a16f28" stroke-width="5"/>
              <path d="M72 -7H115L119 0H68Z" fill="url(#fr-lacquer)" stroke="url(#fr-brass)" stroke-width="3"/>
            </g>
            <path d="M-73 -48L-59 -100Q-54 -122 -29 -126H29Q54 -122 59 -100L73 -48Q55 -27 0 -26Q-55 -27 -73 -48Z" fill="url(#fr-ivory)" stroke="#845c30" stroke-width="2"/>
            <path d="M-67 -75Q0 -53 67 -75L70 -63Q0 -39 -70 -63Z" fill="url(#fr-brass)"/>
            <path d="M-71 -59Q0 -38 71 -59L73 -47Q0 -24 -73 -47Z" fill="url(#fr-lacquer)"/>
            <path d="M-50 -82L-41 -108Q0 -123 41 -108L50 -82Q0 -66 -50 -82Z" fill="url(#fr-glass)" stroke="url(#fr-brass)" stroke-width="4"/>
            <path d="M-19 -111L-23 -78M19 -111L23 -78M-36 -123Q0 -134 36 -123" fill="none" stroke="#ffeabf" stroke-width="3"/>
            <path d="M-10 -136H10V-126H-10ZM-78 -46H78L72 -31H-72Z" stroke="#8d5927" fill="url(#fr-brass)"/>
            <path d="M0 -158V-133" stroke="#936028" stroke-width="4"/><circle cy="-156" r="6" fill="#ffcd70" stroke="#fff4d4" stroke-width="1.5"/>
            <use href="#fr-rose" transform="translate(0 -56) scale(.22)"/>
            <path v-for="i in 11" :key="i" :d="'M'+(i*12-72)+' -41v6'" stroke="#886030" stroke-width="3"/>
          </g>
        </g>
      </svg>
    </div>
    <div class="fr-console">
      <div class="fr-caption"><strong>{{landMessages[s.status]||'选择下降指令'}}</strong><small>{{[s.h,...s.trail].join(' → ')}} m　·　已下降 {{s.trail.length}} 次</small></div>
      <div class="fr-controls">
        <div class="fr-row fr-minor"><button v-for="p in policies" :key="p[0]" :aria-pressed="s.mode===p[0]" :data-voyage-act="'land-'+p[0]" @click="play(p[0])">{{p[1]}}</button></div>
        <div class="fr-row"><button title="回到起点" aria-label="回到起点" @click="play('reset')">↺</button><button data-voyage-act="land-step" @click="play('step')" :disabled="!!s.status">下降一步</button><button data-voyage-act="land-run" @click="play('run')" :disabled="!!s.status">执行到底</button><button class="prime" data-voyage-act="land-check" @click="play('check')">边界复验</button></div>
      </div>
    </div>
  </template>

  <template v-else-if="chapter===2">
    <div class="fr-copy">
      <h2>天文台的<br>最后一夜</h2><h3>星表查重</h3>
      <p>天亮之前，谁能<br>更快查完这份星表？</p>
      <div class="fr-score">
        <label class="fr-read">星体数量<select :value="s.n" @change="play('n',values($event))"><option v-for="n in [8,16,32,64]" :key="n" :value="n">{{n}} 颗</option></select></label>
        <label class="fr-read">编号范围<select :value="s.range" @change="play('range',values($event))"><option v-for="n in [64,256]" :key="n" :value="n">0–{{n-1}}</option></select></label>
        <label class="fr-read">星表特征<select :value="s.dup" @change="play('dup',values($event))"><option v-for="(name,i) in ['无重复','开头重复','末尾重复']" :key="i" :value="i">{{name}}</option></select></label>
      </div>
    </div>
    <div class="fr-stage">
      <div class="fr-map-frame">
        <div class="fr-scroll">
          <svg viewBox="0 0 600 240" aria-hidden="true" class="fr-meridian">
            <g fill="none" stroke="#f4d795" stroke-width=".85">
              <ellipse v-for="i in 6" :key="i" cx="290" cy="120" :rx="i*67" :ry="i*28" transform="rotate(-11,290,120)"/>
              <path v-for="i in 20" :key="'m'+i" d="M290 120 H715" :transform="'rotate('+i*18+',290,120)'"/>
            </g>
          </svg>
          <div class="fr-stars" :class="'fr-stars-'+s.n">
            <span v-for="(n,i) in survey.data" :key="i" :class="{frpair:pair.includes(i),frseen:survey.accesses[s.tick-s.range-1]===i}">
              <i>✦</i><small>{{n}}</small>
            </span>
          </div>
        </div>
        <div class="fr-comparison">
          <div v-for="(k,i) in [survey.pairs,survey.marks]" :key="i" class="fr-result">
            <div class="fr-read"><span>{{i?'标记表 · '+s.range+' 格':'逐对比较 · 常数空间'}}</span>
              <b>{{Math.min(k,s.tick)}} {{i?'次读写':'次比较'}}　{{s.tick>=k?'完成':i&&s.tick<s.range?'初始化':'检索'}}</b>
            </div>
            <div class="fr-bar"><i :style="{width:bar(k)}"></i></div>
          </div>
        </div>
      </div>
    </div>
    <div class="fr-console">
      <div class="fr-caption">
        <strong>哪种方法的步数更少？</strong>
        <small>比较、读或写一次记一步，计入初始化开销。</small>
      </div>
      <div class="fr-controls">
        <div class="fr-row fr-minor"><span>我的预测</span><button data-voyage-act="scan-pairs" :aria-pressed="s.bet==='pairs'" @click="play('bet',0)">逐对比较</button><button data-voyage-act="scan-marks" :aria-pressed="s.bet==='marks'" @click="play('bet',1)">标记表</button></div>
        <div class="fr-row"><button data-voyage-act="scan-step" @click="play('step')" :disabled="s.tick===survey.last">单步</button><button @click="play('more')" :disabled="s.tick===survey.last">+16 步</button><button class="prime" data-voyage-act="scan-run" @click="play('run')" :disabled="s.tick===survey.last">跑到终点　→</button></div>
      </div>
    </div>
  </template>

  <template v-else-if="chapter===3">
    <div class="fr-copy">
      <h2>失真的<br>求救电报</h2><h3>接收机校准</h3>
      <p>翻动拨片，调整解释<br>方式，还原求救电报。</p>
      <div class="fr-score">
        <div class="fr-read">舱号原文 <b>{{s.id}}</b></div>
        <div class="fr-read">实际温度 <b>{{s.target}} °C</b></div>
        <div class="fr-read">目标站名 <b>{{s.label}}</b></div>
      </div>
    </div>
    <div class="fr-stage">
      <div class="fr-telegraph">
        <div class="fr-strip">
          <span>舱号<b>{{packetInfo.id}}</b></span><span>温度<b>{{packetInfo.temp}} °C</b></span><span>站名<b>{{packetInfo.station}}</b></span>
        </div>
        <div class="fr-radio">
          <div class="fr-read"><b>温度字节</b><span>{{s.signed?'八位补码':'无符号整数'}}</span></div>
          <div class="fr-bits">
            <button v-for="(bit,i) in Number(s.raw).toString(2).padStart(8,'0').split('')" :key="i" :data-voyage-act="'bit-'+i" :aria-pressed="bit==='1'" @click="play('bit',+i)"><b>{{bit}}</b><small>{{+i===0&&s.signed?'−':''}}{{2**(7-Number(i))}}</small></button>
          </div>
          <div class="fr-read"><b>站名 · UTF-8</b><span>点竖线切分　{{s.split}} + {{4-s.split}} 字节</span></div>
          <div class="fr-bytes">
            <template v-for="(v,i) in packetInfo.bytes" :key="i">
              <span>{{v.toString(16).toUpperCase()}}</span><button v-if="i<3" :aria-label="'在第 '+(i+1)+' 字节之后切分'" :data-voyage-act="'byte-'+(i+1)" :aria-pressed="s.split===i+1" @click="play('split',i+1)">│</button>
            </template>
          </div>
        </div>
      </div>
    </div>
    <div class="fr-console">
      <div class="fr-caption">
        <strong>{{s.validated?'收到正确回执':'怎样读出原文？'}}</strong>
        <small>{{challenge?'请核对舱号、温度与站名。':'若出现 �，请检查字符切分位置。'}}</small>
      </div>
      <div class="fr-controls">
        <div class="fr-row">
          <button data-voyage-act="tele-text" :aria-pressed="s.text" @click="play('text')">舱号 · {{s.text?'文本':'整数'}} ⇄</button>
          <button data-voyage-act="tele-signed" :aria-pressed="s.signed" @click="play('signed')">温度 · {{s.signed?'有符号':'无符号'}} ⇄</button>
          <button class="prime" data-voyage-act="tele-send" @click="play('send')">{{s.validated?'已确认　✓':'发送核对'}}</button>
        </div>
      </div>
    </div>
  </template>

  <template v-else-if="chapter===4">
    <div class="fr-copy">
      <h2>约瑟夫环</h2><h3>环形救生舱</h3>
      <p>从 {{s.start}} 号开始报数。<br>每数到 {{s.k}}，一人登艇。</p>
      <div class="fr-score">
        <label class="fr-read">人数<input type="range" min="3" max="10" :value="s.n" @change="play('n',values($event))"><b>{{s.n}}</b></label>
        <label class="fr-read">间隔<input type="range" min="2" max="6" :value="s.k" @change="play('k',values($event))"><b>{{s.k}}</b></label>
        <label class="fr-read">起点<input type="range" min="1" :max="s.n" :value="s.start" @change="play('start',values($event))"><b>{{s.start}}</b></label>
        <div class="fr-read">顺序表搬移<b>{{ring.moves}} 次</b></div>
        <div class="fr-read">持有前驱时改链<b>{{ring.order.length}} 次</b></div>
        <div class="fr-read">报数时沿链前进<b>{{ring.hops}} 步</b></div>
      </div>
    </div>
    <div class="fr-stage">
      <svg viewBox="-12 -54 664 438" class="fr-map fr-cast" role="group" aria-label="环形报数台">
        <defs>
          <g id="fr-crew" stroke="#192e53" stroke-width="1.2" fill="url(#fr-ivory)">
            <rect x="9" y="37" width="42" height="34" rx="6" fill="#f6deac"/>
            <path d="M13 63h34v30H35l-5-20-5 20H13Z"/><path d="M13 92h13M34 92h13" stroke-width="6"/>
            <rect x="11" y="38" width="38" height="36" rx="14"/><rect x="3" y="45" width="12" height="28" rx="6"/>
            <rect x="45" y="45" width="12" height="28" rx="6"/><rect x="21" y="52" width="18" height="10" fill="#21477b"/>
            <circle cx="30" cy="26" r="27"/><ellipse cx="30" cy="26" rx="23" ry="20" fill="url(#fr-glass)" stroke="url(#fr-brass)" stroke-width="5"/>
            <path d="M18 23q3-7 11-7" stroke="#fff5df" fill="none" stroke-width="3"/>
          </g>
        </defs>
        <use href="#fr-dial" transform="translate(320 191) scale(1.16 .55)"/>
        <line v-for="(n,i) in ring.seats" :key="n" :x1="seatX(n)" :y1="seatY(n)" :x2="seatX(ring.seats[(i+1)%ring.seats.length])" :y2="seatY(ring.seats[(i+1)%ring.seats.length])" stroke="#ffdd8a" stroke-dasharray="7 5" stroke-width="2"/>
        <path d="M208 133H432L450 162 432 193H208L190 162Z" stroke="url(#fr-brass)" stroke-width="4" fill="#122c58"/>
        <text x="320" y="170" text-anchor="middle" class="fr-cream">{{ring.finished?'幸存 '+ring.current+' 号':'下一声　'+(s.tick%s.k+1)}}</text>
        <g v-for="n in Number(s.n)" :key="n" class="fr-seat" :class="{frgone:!ring.seats.includes(n)}" :transform="'translate('+seatX(n)+','+seatY(n)+')'" :tabindex="ring.seats.includes(n)&&!ring.finished?0:-1" role="button" :aria-label="n+' 号'" @click="ring.seats.includes(n)&&!ring.finished&&play(rope?'wire':'pick',n)" @keydown.enter.prevent="ring.seats.includes(n)&&!ring.finished&&play(rope?'wire':'pick',n)" @keydown.space.prevent="ring.seats.includes(n)&&!ring.finished&&play(rope?'wire':'pick',n)">
          <ellipse rx="40" ry="12" fill="#2c190e55"/>
          <use v-if="ring.seats.includes(n)" href="#fr-crew" x="-30" y="-96"/>
          <path d="M-24 0H24L30 31H-30Z" :fill="ring.current===n?'#955008':'#122c58'" :stroke="s.pick===n?'#ffc63a':'#ffedd2'" :stroke-width="s.pick===n?5:2"/>
          <text y="22" text-anchor="middle" class="fr-cream">{{n}}</text>
        </g>
      </svg>
    </div>
    <div class="fr-console">
      <div class="fr-caption">
        <strong>{{ring.finished?'最后留下 '+ring.current+' 号。':rope?'请替 '+ring.previous+' 号重新接线':s.pick?'你预测 '+s.pick+' 号会留下':'谁会留到最后？'}}</strong>
        <small>{{rope?'绕过 '+ring.current+' 号，点击它的后继。':ring.order.length?'出列　'+ring.order.join(' → '):'点击一名探险员，预测最后结果。'}}</small>
      </div>
      <div class="fr-row">
        <button class="prime" data-voyage-act="ring-run" @click="play('run')" :disabled="ring.finished">推演到底</button>
        <button data-voyage-act="ring-step" @click="play('step')" :disabled="ring.finished">报一声</button>
        <button @click="play('next')" :disabled="ring.finished">下一位出列</button>
        <button title="重置" aria-label="重置" @click="play('reset')">↺</button>
      </div>
    </div>
  </template>

  <template v-else-if="chapter===9">
    <div class="fr-copy">
      <h2>星际配送</h2><h3>紧急断航</h3>
      <p>点航线让目标失联，<br>再点两站重建航线。</p>
      <div class="fr-score">
        <label class="fr-read">目标站<select :value="s.target" @change="play('target',values($event))"><option v-for="(st,i) in stations.slice(1)" :key="i" :value="i+1">{{i+1}} · {{st.name}}　{{st.parcels}} 件</option></select></label>
        <div class="fr-read">相邻站<b>{{links.bfs.neighbors[s.target].join(' · ')||'无'}}</b></div>
        <div class="fr-read">配送顺序<button @click="play('priority')">{{s.priority?'近站优先':'包裹多优先'}} ⇄</button></div>
        <small>{{links.order.join(' › ')||'无可达站点'}}</small>
      </div>
    </div>
    <div class="fr-stage">
      <svg viewBox="-12 -14 759 417" class="fr-map fr-chart" role="group" aria-label="可编辑星图">
        <defs><radialGradient id="fr-orb" cx="32%" cy="20%" r="77%"><stop stop-color="#eaffff"/><stop offset=".48" stop-color="#3b6894"/><stop offset="1" stop-color="#173460"/></radialGradient></defs>
        <g fill="none" stroke="#bd9647">
          <ellipse cx="364" cy="190" rx="354" ry="185" stroke-width="1.5" opacity=".42"/>
          <ellipse cx="364" cy="190" rx="336" ry="172" opacity=".6" stroke-dasharray="1 8" stroke-width="4"/>
        </g>
        <g v-for="(edge,i) in s.links" :key="i" role="button" tabindex="0" class="fr-edge" :class="{closed:!edge[2],current:edge[2]&&routeActive(edge[0],edge[1])}" :aria-label="stations[edge[0]].name+' 至 '+stations[edge[1]].name+(edge[2]?' 封航':' 通航')" :data-voyage-act="'route-'+i" @click="play('edge',+i)" @keydown.enter.prevent="play('edge',+i)">
          <path :d="orbit(edge[0],edge[1])" stroke="transparent" stroke-width="24" fill="none"/>
          <path class="fr-line" :d="orbit(edge[0],edge[1])" fill="none"/>
          <g :transform="'translate('+((vertices[edge[0]][0]+vertices[edge[1]][0])/2)+','+((vertices[edge[0]][1]+vertices[edge[1]][1])/2)+')'"><circle r="13" fill="#fce7be" stroke="#956720" stroke-width="1.5"/><text y="6" text-anchor="middle">{{edge[2]||'×'}}</text></g>
        </g>
        <g v-for="([x,y],i) in vertices" :key="i" role="button" tabindex="0" :aria-label="'搭桥 '+stations[i].name" class="fr-orb" :data-voyage-act="'bridge-'+i" :transform="'translate('+x+','+y+')'" @click="play('link',i)" @keydown.enter.prevent="play('link',i)">
          <ellipse rx="35" ry="11" cy="22" fill="#2a221e42"/><circle r="32" fill="none" :stroke="s.from===i?'#ffca59':s.target===i?'#ffd57a':'#efc986'" :stroke-width="s.from===i||s.target===i?4:1"/>
          <circle r="22" :fill="stepOrder.includes(i)?'#ffd978':'url(#fr-orb)'"/>
          <ellipse v-if="i===3||i===7" rx="37" ry="9" fill="none" stroke="url(#fr-brass)" transform="rotate(-32)" stroke-width="2.5"/><text y="6" class="fr-id" :class="{lit:stepOrder.includes(i)}" text-anchor="middle">{{i}}</text>
          <text :x="i===4?30:0" :y="i===4?42:51" text-anchor="middle" class="fr-shipname">{{stations[i].name}}</text>
        </g>
      </svg>

    </div>
    <div class="fr-console">
      <div class="fr-caption">
        <strong>{{s.from>=0?'从 '+stations[s.from].name+' 搭桥，再点一站。':links.reachable?'最少 '+links.bfs.cost[s.target]+' 跳，最快 '+links.fast.cost[s.target]+' 分钟':'目标失联，请重建航线'}}</strong>
        <small>{{links.reachable?routeName(links.path):'新建的航线耗时 2 分钟。'}}　·　航线数字为分钟数</small>
      </div>
      <div class="fr-controls">
        <div class="fr-row">
          <button :aria-pressed="s.kind==='hops'" @click="play('hops')">最少跳数</button>
          <button :aria-pressed="s.kind==='fast'" @click="play('fast')">最短时间</button>
          <button class="prime" @click="play('step')">逐站访问　{{s.cursor}} / {{links.best.order.length}}</button>
        </div>
        <small v-if="s.history.length">{{s.history.at(-1)}}</small>
      </div>
    </div>
  </template>

  <template v-else>
    <div class="fr-copy">
      <h2>星舰分治</h2><h3>双坞合流</h3>
      <p>从选中的货箱后拆分。<br>单件归位，逐层合流。</p>
      <div class="fr-score">
        <div class="fr-read">当前船坞<b>{{s.active}} · {{docks.d.data.length}} 件</b></div>
        <div class="fr-read" v-if="!docks.d.cut&&!docks.done(docks.d)">切分数量<b>{{s.split}} + {{docks.d.data.length-s.split}}</b></div>
        <div class="fr-read" v-else>已输出<b>{{docks.d.out.join(' · ')||'等待合流'}}</b></div>
        <div class="fr-read">拆分高度<b>{{docks.height}} 层</b></div>
        <div class="fr-read">比较次数<b>{{s.comparisons}} 次</b></div>
      </div>
    </div>
    <div class="fr-stage">
      <svg :viewBox="'-4 -3 708 '+(docks.complete?222:vertical+10)" class="fr-map fr-fleet" role="group" aria-label="船坞拆分树">
        <defs>

          <linearGradient id="fr-engine"><stop stop-color="#ffdc99" stop-opacity="0"/><stop offset="1" stop-color="#ef8d35"/></linearGradient>
        </defs>
        <g v-if="shipNodes.length===1||docks.complete" class="fr-carrier fr-cast" transform="translate(0 115)">
          <g v-for="scale in [1,-1]" :key="scale" :transform="'scale(1,'+scale+')'">
            <path d="M170 1 85 83 206 71 283 5Z" fill="url(#fr-ivory)" stroke="#995929"/>
            <path d="M239 21 289 54 440 55 483 21" fill="#1a456d" stroke="#845728"/>
            <path d="M275 29H458L421 45H295Z" fill="#0e2036" stroke="#d49749"/>
            <path d="M111 39H21V60H111" fill="url(#fr-engine)" class="fr-burn"/>
            <rect x="92" y="33" width="92" height="33" rx="12" fill="url(#fr-ivory)" stroke="#995929"/>
            <path d="M119 37V62 M130 37V62 M141 37V62" stroke="#123a62" stroke-width="5"/>
            <path d="M468 19 564 52 508 0" fill="url(#fr-ivory)" stroke="#885824"/>
          </g>
          <path d="M106 -34H522L607 -24 654 0 607 24 522 34H106L76 0Z" fill="url(#fr-ivory)" stroke="#a3672b" stroke-width="2"/>
          <path d="M564 -17H596L619 0 596 17H564Z" fill="#153f68" stroke="#955826"/>
          <g v-for="(value,i) in shipNodes[0].data" :key="i" :transform="'translate('+(126+52*i)+' 0)'" role="button" :tabindex="!docks.complete&&i<7?0:-1" :aria-label="'第 '+(i+1)+' 件后切分'" @click="!docks.complete&&i<7&&play('cut',i+1)" @keydown.enter.prevent="!docks.complete&&i<7&&play('cut',i+1)">
            <rect x="-22" y="-20" width="44" height="40" rx="5" :fill="i<s.split&&!docks.complete?'#14324f':'#0f2339'" :stroke="docks.complete||i<s.split?'#f3ce88':'#f5ddae'"/>
            <text y="6" text-anchor="middle">{{docks.complete?shipNodes[0].out[i]:value}}</text>
          </g>
          <use href="#fr-rose" transform="translate(583 0) scale(.2)"/><path v-if="!docks.complete" :d="'M'+(100+s.split*52)+' -50v100'" stroke="#ffda76" stroke-width="3" stroke-dasharray="4 4"/>
        </g>
        <g v-for="n in (docks.complete?[]:shipNodes.slice(1))" :key="'line'+n.id">
          <line :x1="boxX(n)" :y1="boxY(n)" :x2="boxX(parentOf(n))" :y2="boxY(parentOf(n))" :stroke="docks.done(n)?'#e9c782':'#7794b9'" stroke-width="2"/>
        </g>
        <g v-for="n in (docks.complete?shipNodes.slice(0,1):shipNodes)" :key="n.id" :class="{done:docks.done(n),active:s.active===n.id}" class="fr-hull" role="button" tabindex="0" :aria-label="'船坞 '+n.id" :data-voyage-act="'dock-'+n.id" :transform="'translate('+boxX(n)+','+boxY(n)+')'" @click="play('focus',0,n.id)" @keydown.enter.prevent="play('focus',0,n.id)">
          <path :d="'M-'+(n.data.length*31)+' -16 h'+(n.data.length*62)+' l9 12 -9 20 h-'+(n.data.length*62)+' l-9 -20Z'"/>
          <text text-anchor="middle" y="6">{{(docks.done(n)?n.out:n.data).join('　')}}</text>
        </g>
      </svg>

    </div>
    <div class="fr-console">
      <div class="fr-caption">
        <strong>{{docks.complete?'全部归位，星舰合流。':docks.ready?'哪一边的队首更小？':'从哪件货箱后切开？'}}</strong>
        <div class="fr-minor fr-pick">
          <template v-if="!docks.d.cut&&!docks.done(docks.d)">
            <button v-for="(n,i) in docks.d.data" :key="i" :aria-pressed="i===s.split-1" :disabled="i===docks.d.data.length-1" @click="play('cut',i+1)">{{n}}</button>
          </template>
          <template v-else-if="docks.ready&&!docks.done(docks.d)">
            <button data-voyage-act="ship-left" :disabled="!docks.left.length" @click="play('left')">左队　{{docks.left.join(' · ')||'空'}}</button><button data-voyage-act="ship-right" :disabled="!docks.right.length" @click="play('right')">右队　{{docks.right.join(' · ')||'空'}}</button>
          </template>
          <span v-else>{{docks.done(docks.d)?'此船坞已完成':'请先完成下一级船坞'}}</span>
        </div>
      </div>
      <div class="fr-controls">
        <div class="fr-row">
          <button class="prime" data-voyage-act="split" :disabled="!!docks.d.cut||docks.done(docks.d)" @click="play('split')">拆分此坞</button>
          <button data-voyage-act="merge" :disabled="docks.done(docks.d)||challenge&&docks.ready" @click="play('merge')">合并此坞</button>
        </div>
        <div class="fr-row fr-minor"><span>可合流</span><button v-for="n in available" :key="n.id" @click="play('focus',0,n.id)">{{n.id}}</button><span v-if="!available.length">—</span></div>
      </div>
    </div>
  </template>
</div>
</template>
