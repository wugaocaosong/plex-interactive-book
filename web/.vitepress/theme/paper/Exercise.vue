<script setup lang="ts">
import {computed,ref,watch} from 'vue'
import type {Lesson} from './lessons'
import {names,type FieldKind} from './leaves'
const props=defineProps<{lesson:Lesson;kind:FieldKind;round:number;solved:boolean}>()
const emit=defineEmits<{next:[];answer:[ok:boolean,msg:string,option:string]}>()
const frame=ref(props.solved||props.round?2:0)
const trial=computed(()=>props.lesson.trials[props.round])
const wrong=ref(-1)
watch(()=>props.round,()=>{wrong.value=-1})
function check(i:number){
  const ok=i===trial.value[2]
  wrong.value=ok?-1:i
  emit('answer',ok,ok?'答对了。'+trial.value[3]:'再看看第 '+(frame.value+1)+' 步，试试其他选项。',trial.value[1][i])
}

const cards=computed(()=>{
  const i=frame.value
  switch (props.kind) {
    case 'insert':return [['A','B','C',''],['A','','B','C'],['A','X','B','C']][i]
    case 'sort':return [['2','4','7','3'],['2','4','','7'],['2','3','4','7']][i]
    case 'edge':return ['2','5','5','5','9']
    case 'types':return ['12','−2.5','True']
    case 'undo':return ['2','3','4']
    case 'heap':return [['8','5','7','9'],['8','9','7','5'],['9','8','7','5']][i]
    case 'graph':return ['A','B','C','D']
    default:return ['1','2','3']
  }
})
function highlighted(index:number){
  switch(props.kind){
    case 'guide':return index===([-1,2,0][frame.value])
    case 'terms':return index===(frame.value===2?1:2)
    case 'types':return index===frame.value
    case 'undo':return index===0||index===[1,-1,2][frame.value]
    case 'insert':return index===[3,1,1][frame.value]
    case 'sort':return index===[3,2,1][frame.value]
    case 'edge':return index===[2,1,1][frame.value]
    case 'heap':return cards.value[index]==='9'
    case 'graph':return index===[0,2,3][frame.value]
    default:return false
  }
}
const stack=computed(()=>props.kind==='terms'||(props.kind==='guide'&&frame.value!==2))
const constellation=[[380,47],[217,111],[543,111],[123,180]]
const diskPositions=[[0,1,1],[2,1,1],[2,2,2]]
const stepLabel=computed(()=>frame.value===2?'从头推演':'下一步')
function advance(){frame.value=(frame.value+1)%props.lesson.frames.length}
</script>
<template>
  <div class="f-scene f-exercise">
    <div class="f-label">
      <div class="f-title" :style="{'--chars':names[kind].length}">{{names[kind]}}</div>
      {{lesson.lead}}
    </div>

    <button type="button" class="f-orrery" :aria-label="stepLabel+'，当前演示 '+lesson.frames[frame][0]" @click="advance">
      <svg viewBox="0 0 760 300" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="fe-brass">
            <stop stop-color="#845421"/><stop offset=".1" stop-color="#e4a94f"/><stop offset=".26" stop-color="#fff2c9"/>
            <stop offset=".53" stop-color="#d3943a"/><stop offset=".74" stop-color="#fff1c6"/><stop offset=".96" stop-color="#b47730"/><stop offset="1" stop-color="#74401e"/>
          </linearGradient>
          <linearGradient id="fe-ivory" x2=".43" y2="1">
            <stop stop-color="#fffdf0"/><stop offset=".65" stop-color="#f5e3be"/><stop offset="1" stop-color="#d9ad72"/>
          </linearGradient>
          <linearGradient id="fe-ink" x2=".42" y2="1">
            <stop stop-color="#4d6896"/><stop offset=".5" stop-color="#173967"/><stop offset="1" stop-color="#081e45"/>
          </linearGradient>
          <radialGradient id="fe-glass" cx=".32" cy=".22" r=".86">
            <stop stop-color="#7595c3"/><stop offset=".25" stop-color="#305080"/><stop offset="1" stop-color="#071735"/>
          </radialGradient>
          <g id="fe-rod">
            <rect x="-9" y="60" width="18" height="137" fill="url(#fe-brass)" stroke="#654124"/>
            <circle cy="57" r="14" fill="url(#fe-brass)" stroke="#fff4ca"/>
            <ellipse cy="200" rx="83" ry="16" fill="url(#fe-ink)" stroke="url(#fe-brass)" stroke-width="5"/>
          </g>
          <g id="fe-pin">
            <circle r="36" fill="url(#fe-brass)" stroke="#7b4b1f" stroke-width="2"/>
            <circle r="31" fill="currentColor" stroke="#ffe3a5" stroke-width="2"/>
            <path d="M-24 -8 Q-17 -27 6 -24" stroke="#fff9de" opacity=".45" stroke-width="3" fill="none"/>
          </g>
        </defs>
        <g class="fe-shadow">
          <path d="M31 211v24a349 56 0 0 0 698 0v-24Z" fill="url(#fe-brass)" stroke="#85542e" stroke-width="2"/>
          <path d="M33 215v14a347 55 0 0 0 694 0v-14Z" fill="#10294c" stroke="#fff2c6" stroke-width="2"/>
          <path d="M35 221a345 55 0 0 0 690 0" stroke="url(#fe-brass)" stroke-dasharray="8 15" stroke-width="10" fill="none"/>
          <ellipse cx="380" cy="211" rx="349" ry="56" fill="url(#fe-ivory)" stroke="url(#fe-brass)" stroke-width="5"/>
          <ellipse cx="380" cy="211" rx="328" ry="52" fill="none" stroke="#987446" stroke-width="6" stroke-dasharray="1 9"/>
          <ellipse cx="380" cy="211" rx="304" ry="46" fill="url(#fe-ink)" stroke="#aa7738" stroke-width="3"/>
          <path d="M84 211H676 M161 182L599 240 M161 240L599 182 M380 166V256" fill="none" stroke="#b69a6770"/>
          <ellipse cx="380" cy="211" rx="235" ry="34" fill="none" stroke="#ffe6a8" stroke-width="1.4"/>
        </g>
        <g v-if="kind==='tower'" class="fe-shadow">
          <g v-for="n in 3" :key="n" :transform="'translate('+(170+210*(n-1))+' 0)'">
            <use href="#fe-rod"/><text y="212" font-size="31">{{'ABC'[n-1]}}</text>
          </g>
          <g v-for="(slot,j) in diskPositions[frame]" :key="'disk'+j" class="fe-shift"
             :style="{transform:'translate('+(170+210*slot)+'px,'+(184-37*(j===0?0:frame===2?j:j-1))+'px) scaleX('+(1-j*.22)+')'}">
            <path d="M-92 -25v21a92 12 0 0 0 184 0v-21Z" :fill="['url(#fe-brass)','url(#fe-ink)','url(#fe-ivory)'][j]" stroke="#815326" stroke-width="2"/>
            <ellipse cy="-25" rx="92" ry="12" fill="url(#fe-ivory)" stroke="#d8a966" stroke-width="3"/>
            <path d="M-9 -31V-25 Q0 -18 9 -25V-31" fill="url(#fe-brass)"/>
          </g>
        </g>
        <g v-else-if="kind==='heap'||kind==='graph'" class="fe-shadow">
          <path d="M123 180L217 111 380 47 543 111" stroke="#795634" stroke-width="12" fill="none"/>
          <path d="M123 180L217 111 380 47 543 111" stroke="url(#fe-brass)" stroke-width="8" fill="none"/>
          <g v-for="(v,j) in cards" :key="v" class="fe-shift"
            :style="{transform:'translate('+constellation[j][0]+'px,'+constellation[j][1]+'px)'}">
            <use href="#fe-pin" :class="{lit:highlighted(j)}"/>
            <text y="13" :class="{lit:highlighted(j)}">{{v}}</text>
          </g>
        </g>
        <g v-else-if="kind==='bucket'" class="fe-shadow">
          <g v-for="n in 5" :key="n" :transform="'translate('+(120+130*(n-1))+' 0)'">
            <ellipse cy="135" rx="58" ry="14" fill="#081835" stroke="url(#fe-brass)" stroke-width="5"/>
            <g v-if="n===3" transform="translate(0 104)">
              <use href="#fe-pin" :class="{lit:!frame}"/><text y="13" :class="{lit:!frame}">7</text>
              <g v-if="frame" transform="translate(0 -68)">
                <use href="#fe-pin" :class="{lit:frame===2}"/><text y="12" font-size="33" :class="{lit:frame===2}">12</text>
              </g>
            </g>
            <path d="M-58 135l10 66q48 18 96 0l10 -66q-58 26 -116 0Z" :fill="n===3?'url(#fe-brass)':'url(#fe-ink)'" stroke="url(#fe-brass)" stroke-width="4"/>
            <text y="192" :class="{lit:n===3}">{{n-1}}</text>
          </g>
        </g>
        <g v-else-if="kind==='growth'" class="fe-shadow">
          <g v-for="(qty,i) in [8,16,32]" :key="i" :transform="'translate('+(178+202*i)+' 0)'">
            <g v-for="j in qty/4" :key="j" :transform="'translate(0 '+(220-j*19)+')'">
              <path d="M-65 -18v18a65 10 0 0 0 130 0v-18Z" :fill="i===frame?'url(#fe-brass)':'url(#fe-ink)'" stroke="#b68246"/>
              <ellipse cy="-18" rx="65" ry="10" fill="url(#fe-ivory)" stroke="#c1985a"/>
            </g>
            <text :y="176-qty*4.75" class="fe-numeral">{{qty}}</text>
          </g>
        </g>
        <g v-else-if="kind==='order'" class="fe-shadow">
          <path d="M248 94v118h26M248 165h26M248 94h26" stroke="url(#fe-brass)" stroke-width="6" fill="none"/>
          <text v-for="(v,i) in [5,2,0]" :key="v" x="211" :y="[106,177,225][i]" class="fe-numeral">{{v}}</text>
          <g class="fe-shift" :style="{transform:'translate(410px,'+[94,163,208][frame]+'px)'}">
            <path v-if="frame!==2" d="M-17 -20L0 36 17 -20" fill="url(#fe-brass)"/>
            <path d="M-95 4H-72L-42 -36H42L72 4H95" stroke="url(#fe-brass)" stroke-width="9" fill="none"/>
            <path d="M-58 -18v-20a58 53 0 0 1 116 0v20Z" fill="url(#fe-ivory)" stroke="url(#fe-brass)" stroke-width="3"/>
            <rect x="-72" y="-38" width="144" height="21" rx="7" fill="url(#fe-brass)"/>
            <circle cy="-59" r="20" fill="url(#fe-glass)" stroke="url(#fe-brass)" stroke-width="4"/>
          </g>
        </g>
        <g v-else class="fe-shadow">
          <g v-for="(v,j) in cards" :key="kind==='edge'?j:v" class="fe-shift"
            :style="{
              transform: stack ?
                'translate('+(kind==='terms'&&frame===1&&j===2?545:380)+'px,'+(183-j*65)+'px) scale(1,.58)' :
                'translate('+(380+(j-(cards.length-1)/2)*(cards.length===3?204:cards.length===4?156:130))+'px,'+(highlighted(j)?126:152)+'px)',
              opacity:(kind==='edge'&&(frame===1&&j>2||frame===2&&j!==1))||kind==='undo'&&!highlighted(j)?'.62':'1'
            }" v-show="!(kind==='terms'&&frame===2&&j===2)">
            <g v-if="v">
              <rect x="-53" y="-48" width="116" height="117" rx="9" fill="url(#fe-brass)" stroke="#6e4522" stroke-width="2"/>
              <rect x="-57" y="-56" width="114" height="114" rx="9" :fill="highlighted(j)?'url(#fe-brass)':'url(#fe-ink)'" stroke="url(#fe-ivory)" stroke-width="4"/>
              <rect x="-49" y="-48" width="98" height="98" rx="5" fill="none" stroke="#f6d998" stroke-width="2"/>
              <path d="M-12 -47L0 -40 12 -47 M-12 49L0 42 12 49" fill="url(#fe-ivory)"/>
              <text :transform="stack?'scale(1 1.45)':undefined" :font-size="kind==='types'?36:54" :y="kind==='types'?13:19" :class="{lit:highlighted(j)}">{{v}}</text>
            </g>
            <rect v-else x="-54" y="-54" width="108" height="113" rx="9" stroke="#ffdf9a" stroke-width="4" stroke-dasharray="9 5" fill="#17376890"/>
            <text v-if="kind==='edge'" y="98" font-size="25" class="fe-numeral">{{j}}</text>
          </g>
        </g>
      </svg>
    </button>
    <div class="f-frame">
      <div class="f-modes"><button v-for="(_,i) in lesson.frames" :key="i" :aria-pressed="frame===i" :aria-label="'第 '+(i+1)+' 步'" @click="frame=i">0{{i+1}}</button></div>
      <div class="fe-description" :key="frame" aria-live="polite">
        <div class="f-eq">{{lesson.frames[frame][0]}}</div>
        <div>{{lesson.frames[frame][1]}}</div>
      </div>
      <button @click="advance">{{stepLabel}} {{frame===2?'↺':'→'}}</button>
    </div>
    <div class="f-test">
      <div>{{trial[0]}}</div>
      <div class="fe-answers">
        <button v-for="(option,i) in trial[1]" :key="option" :disabled="solved" :aria-pressed="solved&&i===trial[2]" :class="{wrong:wrong===i}" @click="check(i)">{{option}}</button>
        <button v-if="solved" class="f-primary" @click="emit('next')">{{round?'重新练习':'再想一步'}} →</button>
      </div>
    </div>
  </div>
</template>
