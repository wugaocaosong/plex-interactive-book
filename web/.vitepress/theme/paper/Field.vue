<script setup lang="ts">
import {computed,ref,watch} from 'vue'
import {localLearningKey} from '../learning-scope'
import {expeditions,names,type FieldKind} from './leaves'
import {lessons,examples} from './lessons'
import {logStep} from './coach'
import Exercise from './Exercise.vue'
const props=defineProps<{kind:FieldKind;paused:boolean;unfold:number}>()
const emit=defineEmits<{sound:[tone:'tick'|'move'|'success']}>()
const k=props.kind
const number=Object.values(expeditions).indexOf(k)
const lesson=k in lessons?lessons[k as keyof typeof lessons]:undefined
const key=localLearningKey('field:'+k+':1')
const modes=['前序','中序','后序']
function traverse(n:number,order:number):number[]{
  if(n>7)return []
  const left=traverse(2*n,order),right=traverse(2*n+1,order)
  return order===0?[n,...left,...right]:order===1?[...left,n,...right]:[...left,...right,n]
}
const coordinates=[[50,11],[29,47],[71,47],[16,84],[41,84],[59,84],[84,84]]
const steps=[[26.8,83],[37.5,70],[49,59],[61,50],[72,42]]
const ways=[1,1]
for(let n=2;n<=7;n++)ways.push(ways[n-1]+ways[n-2])
const targets=[6,7,8,10]
function change(total:number,optimal:boolean):number[]{
  const plans:number[][]=[[]]
  for(let amount=1;amount<=total;amount++){
    const choices=[4,3,1].filter(v=>v<=amount)
    const options=choices.map(v=>[v,...plans[amount-v]])
    plans.push(optimal?options.reduce((a,b)=>a.length<=b.length?a:b):options[0])
  }
  return plans[total]
}
const initial=()=>({stack:0,queue:0,order:0,count:3,step:5,solved:false,amount:0,open:false,round:0})
function restore(){
  const state=initial()
  try{
    const saved=JSON.parse(localStorage.getItem(key)||'null')
    const limits={stack:3,queue:3,order:2,count:7,step:7,amount:3,round:1}
    if(saved && typeof saved.solved==='boolean' && typeof saved.open==='boolean' &&
      Object.entries(limits).every(([name,max])=>Number.isInteger(saved[name])&&saved[name]>=0&&saved[name]<=max)&&saved.step>=5)
      return {...state,...saved} as typeof state
  }catch{ /* Read without persistence. */ }
  return state
}
const s=ref(restore())
watch(s,()=>{try{localStorage.setItem(key,JSON.stringify(s.value))}catch{ /* optional */ }},{deep:true,flush:'sync'})
const code=ref(false),notice=ref(''),input=ref(s.value.solved?String(ways[s.value.step]):''),jump=ref(0)
const resetId=ref(0)
const path=computed(()=>traverse(1,s.value.order))
const visited=computed(()=>path.value.slice(0,s.value.count))
const total=computed(()=>targets[s.value.amount])
const coins=computed(()=>[change(total.value,false),change(total.value,true)])
const summary=computed(()=>{
  if(k==='mint'&&s.value.open)return coins.value[0].length===coins.value[1].length?'这次贪心也达到了最少枚数。':'局部最优不保证全局最优。'
  if(k==='steps'&&s.value.solved)return '两组走法相加，得到 '+ways[s.value.step]+' 种。'
  if(lesson&&s.value.solved)return lesson.trials[s.value.round][3]
  return ''
})
const snippet=computed(()=>examples(k,s.value.order,s.value.step,total.value))
function report(msg:string,ok=false){
  notice.value=msg
  emit('sound',ok?'success':'tick')
}
function restart(){
  resetId.value++;s.value={...initial(),count:0}
  input.value='';jump.value=0
  report('')
}
function unload(side:'stack'|'queue',n:number){
  const isStack=side==='stack'
  const right=n===(isStack?3-s.value.stack:1+s.value.queue)
  logStep(k,right?'solve':'retry',(isStack?'栈':'队列')+' · 选择 '+n+' 号箱',isStack?'看栈顶。最先放入的箱子在最下面。':'找到向左的箭头。新箱子从右边加入，左边是谁等得最久？')
  if(n!==(isStack?3-s.value.stack:1+s.value.queue))return report(isStack?'先从栈顶拿最上面的一箱。':'出口在左侧，先取最靠左的一箱。')
  s.value[side]++
  report(s.value.stack+s.value.queue===6?'同样的入舱顺序，栈倒着出，队列顺着出。':(isStack?'栈顶':'队首')+'取出了 '+n+' 号箱。',true)
}
function visit(n:number){
  logStep(k,n!==path.value[s.value.count]?'retry':s.value.count===6?'solve':'try',modes[s.value.order]+' · '+[...visited.value,n].join(' → '),['先记录根，再走完左子树，最后走右子树。','先找到最左边还没访问的节点，回到根后再转向右边。','先走完两棵子树，最后才回到根。'][s.value.order])
  if(n!==path.value[s.value.count])return report(['先记下根，再走完左子树。','先找左子树里最靠左的节点。','两棵子树都走完，才能记下根。'][s.value.order])
  s.value.count++
  report(s.value.count===7?'七颗星都已点亮。换一种顺序，再走一次。':'',true)
}
function verify(){
  if(s.value.solved){
    s.value.step=s.value.step===7?5:s.value.step+1
    s.value.solved=false;input.value='';jump.value=0;report('');return
  }
  const answer=/^\d+$/.test(input.value)?input.value:'未填有效数字'
  logStep(k,Number(answer)===ways[s.value.step]?'solve':'retry','第 '+s.value.step+' 阶 · '+ways[s.value.step-2]+' + '+ways[s.value.step-1]+' = '+answer,'第 '+s.value.step+' 阶只可能从第 '+(s.value.step-2)+' 阶或第 '+(s.value.step-1)+' 阶到达。要相加的是走法数。')
  if(!/^\d+$/.test(input.value)||Number(input.value)!==ways[s.value.step])return report('把两种出发位置的走法数加起来，再试试。')
  s.value.solved=true
  report('对了！最后一步的起点不同，两组走法不会重复。',true)
}
</script>
<template>
  <div class="field" :class="'field-'+k" :data-field="k" @keydown.stop>
    <div class="field-folio">{{String(number).padStart(2,'0')}}　{{lesson?'准备练习':names[k]}}</div>
    <div v-if="code" class="field-code">
      <div class="f-title">{{names[k]}}</div>
      <div>{{snippet[0]}}</div>
      <div class="f-script" :key="snippet[1]"><div v-for="line in snippet[1].split('\n')"  :class="{accent:line.startsWith('›')}">{{line.replace(/^›/,'')}}</div></div>
      <div>{{snippet[2]}}</div>
    </div>
    <template v-else>
      <div v-if="k==='dock'" class="f-scene f-dock">
        <div v-for="side in (['stack','queue'] as const)" :key="side" class="f-half" :class="'f-'+side">
          <div class="f-label"><div class="f-title">{{side==='stack'?'栈':'队列'}} <small>{{side==='stack'?'后进先出':'先进先出'}}</small></div>
            {{side==='stack'?'依次装入 1、2、3，只能从顶部取出。':'同样按 1、2、3 入队。从队首离开。'}}
          </div>
          <div class="f-machine">
            <TransitionGroup name="cargo">
              <button v-for="n in (side==='stack'?[1,2,3].slice(0,3-s.stack):[1,2,3].slice(s.queue))" :key="n" class="f-box" :aria-label="(side==='stack'?'栈':'队列')+n+'号箱'" @click="unload(side,n)">{{n}}</button>
            </TransitionGroup>
          </div>
          <div class="f-output">
            <div>{{s[side]?'已取出　'+(side==='stack'?[3,2,1]:[1,2,3]).slice(0,s[side]).join(' → '):side==='stack'?'先出栈的是哪一箱？':'先出队的是哪一箱？'}}</div>
            <button v-for="n in 3" :key="n" :disabled="side==='stack'?n>3-s.stack:n<=s.queue" @click="unload(side,n)">{{n}}</button>
          </div>
        </div>
      </div>
      <div v-else-if="k==='atlas'" class="f-scene f-atlas">
        <div class="f-half">
          <div class="f-label"><div class="f-title">二叉树遍历</div>
            <div class="f-modes"><button v-for="(m,i) in modes" :key="m" :aria-pressed="s.order===i" @click="s.order=i;s.count=0;report('')">{{m}}</button></div>
            {{['先记录根节点，再依次遍历左子树和右子树。','先遍历左子树，再记录根节点，最后遍历右子树。','先遍历左右子树，最后记录根节点。'][s.order]}}
          </div>
          <div class="f-trail">已访问　{{visited.join(' → ')||'等待出发'}}</div>
        </div>
        <div class="f-half f-night">
          <div class="f-map">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <line v-for="n in 6" :key="n" :x1="coordinates[Math.floor((n-1)/2)][0]" :y1="coordinates[Math.floor((n-1)/2)][1]" :x2="coordinates[n][0]" :y2="coordinates[n][1]" :stroke="visited.includes(n+1)?'#ffce64':'#e4d5b9'" stroke-width=".65"/>
            </svg>
            <button v-for="([x,y],i) in coordinates" :key="i" :style="{left:x+'%',top:y+'%'}" :disabled="visited.includes(i+1)" @click="visit(i+1)">{{i+1}}</button>
          </div>
          <div class="f-ask">{{s.count===7?'✦　遍历完成':'下一站是几号？点击星点'}}</div>
        </div>
      </div>
      <div v-else-if="k==='steps'" class="f-scene f-steps">
        <div class="f-moon">
          <div class="f-label"><div class="f-title">登上第{{'五六七'[s.step-5]}}阶</div>每次只能迈一阶或两阶。<br>最后一步，从哪里出发？</div>
          <svg :key="s.step" viewBox="0 0 200 100" preserveAspectRatio="none" aria-hidden="true">
            <path d="M98 54 Q108 17 144 37 l-5 0 m5 0 l-2 -5" stroke="#bb7c15" :opacity="jump===1?.15:1"/>
            <path d="M122 45 Q128 30 144 37 l-5 0 m5 0 l-2 -5" stroke="#2754ad" :opacity="jump===2?.15:1"/>
          </svg>
          <button v-for="([x,y],i) in steps" :key="i" :style="{left:x+'%',top:y+'%','--y':y+'%'}" :class="{lit:s.solved&&i===4}" :aria-label="'查看第'+(s.step-4+i)+'阶'" @click="jump=4-i;report('第 '+(s.step-4+i)+' 阶'+(i===4&&!s.solved?'是目标。':'有 '+ways[s.step-4+i]+' 种走法。'))">{{s.step-4+i}}</button>
        </div>
        <div class="f-sums">
          <div>到第 {{s.step-2}} 阶，有 {{ways[s.step-2]}} 种走法。<br>到第 {{s.step-1}} 阶，有 {{ways[s.step-1]}} 种走法。</div>
          <form @submit.prevent="verify">
            <div>到第 {{s.step}} 阶呢？</div>
            <button type="button" @click="jump=2">{{ways[s.step-2]}}</button> +
            <button type="button" @click="jump=1">{{ways[s.step-1]}}</button> =
            <input aria-label="走法总数" inputmode="numeric" maxlength="3" v-model.trim="input" :readonly="s.solved" :placeholder="s.solved?String(ways[s.step]):'?'">
            <button class="f-primary">{{s.solved?s.step===7?'重走':'下一阶':'验证'}}</button>
          </form>
        </div>
      </div>
      <div v-else-if="k==='mint'" class="f-scene f-mint">
        <div v-for="(list,i) in coins" :key="i" class="f-half" :class="{'f-night':i}">
          <div class="f-label"><div class="f-title">{{i?'还能更少吗？':'先拿大的？'}}</div>
            {{i?'试试其他组合，找出最少枚数。':'用面值 1、3、4 的硬币凑出 '+total+'。每次拿不超过余额的最大面值。'}}
          </div>
          <button v-if="i&&!s.open" class="f-reveal" @click="logStep(k,'observe','凑 '+total+' · 贪心 '+coins[0].join(' + ')+'，最少枚数方案 '+coins[1].join(' + '));s.open=true;report(coins[0].length===list.length?'这次贪心也达到了最少枚数。':'一个反例就能说明，局部最优不保证全局最优。',true)">揭开另一种方案 ↗</button>
          <div v-else class="f-wallet" :key="total">
            <div class="f-coins"><span v-for="(v,j) in list" :key="j" :style="{animationDelay:j*.1+'s'}">{{v}}</span></div>
            <div class="f-eq">{{list.join(' + ')}} = {{total}}</div>
            {{i?'最优':'贪心'}}方案　用了 {{list.length}} 枚
          </div>
          <button v-if="!i" class="f-exchange" @click="s.amount=(s.amount+1)%targets.length;s.open=false;report('')">换个金额试试 ↗</button>
        </div>
      </div>
      <Exercise v-else-if="lesson" :key="resetId" :lesson="lesson" :kind="k" :round="s.round" :solved="s.solved" @next="s.round=1-s.round;s.solved=false;report('')" @answer="(ok,msg,option)=>{logStep(k,ok?'solve':'retry',lesson!.trials[s.round][0]+'　'+option,s.round?'second':'first');s.solved=ok;report(msg,ok)}"/>
    </template>
    <div class="f-tools">
      <div role="status">{{code?'':notice||summary}}</div>
      <button v-if="!code" @click="restart">重来</button>
      <button class="f-primary" @click="code=!code">{{code?'返回推演':k==='guide'||k==='terms'?'读法':'看代码'}}</button>
    </div>
  </div>
</template>
<style src="./field.css"></style>
