
import type { Lesson } from './field-lessons'
import { pair,control } from './field-pair'

const section='chapter_dynamic_programming/knapsack_problem'
const left=`<div class="bs-kicker">14.4　·　月面科学载荷</div>
<h2 class="bs-title">一件仪器，能装两次吗？</h2>
<p class="bs-copy">着陆器的载重上限为 4。仓库只有一件仪器，重量为 2，科学价值为 3。</p>
<div class="field-art rover"></div>
<p class="bs-copy">用一行表格记录每种容量能装下的最大价值。试试两个方向，看看计算容量 4 时，读到的容量 2 是哪一轮的值。</p>`
const right=`<h2 class="bs-title">更新方向</h2>
<div class="pack-lab" data-text-ignore>
<div class="bs-actions">${control('ascending','正序 2 → 4')}${control('descending','倒序 4 → 2')}</div>
<div class="pack-formula">dp[j] = max(dp[j], dp[j−2] + 3)</div>
<div class="pack-table"></div>
<div role="status"></div>
<div class="bs-actions">${control('back','上一步')}${control('next','下一步')}${control('reset','重来')}</div>
<div class="bs-actions">${control('switch','允许重复选取')}</div>
</div>`
function draw(panel:HTMLElement,up:boolean,step:number,repeat:boolean){
  const dp=[0,0,0,0,0]
  let j=-1,read=0
  for(let n=0;n<step;n++){
    j=up?2+n:4-n
    read=dp[j-2]
    dp[j]=Math.max(dp[j],read+3)
  }
  Object.assign(panel.dataset,{up,step,repeat})
  const btn=(key:string)=>panel.querySelector<HTMLButtonElement>('[data-field-key="'+key+'"]')!
  btn('ascending').setAttribute('aria-pressed',String(up))
  btn('descending').setAttribute('aria-pressed',String(!up))
  btn('next').disabled=step===3
  btn('back').disabled=!step
  btn('switch').textContent=repeat?'恢复单件限制':'允许重复选取'
  panel.querySelector('.pack-table')!.innerHTML=`<span>容量</span>${dp.map((_,k)=>`<span>${k}</span>`).join('')}<span>价值</span>${dp.map((v,k)=>`<b class="${k===j?'pack-write':k===j-2?'pack-read':''}">${v}</b>`).join('')}`
  const result=repeat?(up?'允许重复，装两件得到 6。':'只读旧值，漏掉了两件的解。'):(up?'同一件被算了两次，6 不合法！':'只装一次，最大价值为 3。')
  panel.querySelector('[role=status]')!.textContent=(repeat?'完全背包':'0-1 背包')+'　'+(!step?'从全 0 开始。蓝格是读取来源，金格是写入位置。':
    `读 dp[${j-2}] = ${read}，写入 dp[${j}] = ${dp[j]}。`+(step===3?result:''))
}

export const packLesson:Lesson={
  section,
  prepare(body){
    const anchor=body.querySelector<HTMLElement>('[data-block="blk-97884d5681920a84"]')!
    pair(anchor,'payload',section,left,right)
    draw(body.querySelector('.pack-lab')!,true,0,false)
  },
  click(button){
    const root=button.closest<HTMLElement>('.pack-lab')!
    const key=button.dataset.fieldKey
    const up=root.dataset.up==='true', repeat=root.dataset.repeat==='true'
    const step=Number(root.dataset.step)
    if(key==='switch')draw(root,up,step,!repeat)
    else if(key==='next'||key==='back')draw(root,up,Math.min(3,Math.max(0,step+(key==='next'?1:-1))),repeat)
    else draw(root,key==='reset'?up:key==='ascending',0,repeat)
  }
}
