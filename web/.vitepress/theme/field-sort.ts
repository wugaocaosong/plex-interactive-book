
import type { Lesson } from './field-lessons'
import { pair,control } from './field-pair'

const section='chapter_sorting/quick_sort'
const original=[4,6,1,5,2,7,3]
function partition(input:number[]){
  const a=input.slice(),pivot=a[0]
  let i=0,j=a.length-1
  const frame=(note:string)=>({a:a.slice(),i,j,note})
  const frames=[frame('基准是首项 4。先让 j 从右侧找小于 4 的数。')]
  while(i<j){
    while(i<j&&a[j]>=pivot){j--;frames.push(frame('j 左移，跳过不小于基准的数。'))}
    while(i<j&&a[i]<=pivot){i++;frames.push(frame('i 右移，跳过不大于基准的数。'))}
    if(i<j){
      const note=`交换 ${a[i]} 和 ${a[j]}，让它们回到正确的一侧。`
      ;[a[i],a[j]]=[a[j],a[i]]
      frames.push(frame(note))
    }
  }
  ;[a[0],a[i]]=[a[i],a[0]]
  frames.push(frame('指针相遇，交换首项与相遇位置。点击已确定最终位置的数。'))
  return frames
}
const frames=partition(original)
const row=(a:number[])=>a.map((v,i)=>control('pick'+i,String(v))).join('')
const actions=(list:string[][])=>`<div class="bs-actions">${list.map(([k,v])=>control(k,v)).join('')}</div>`
const left=`<div class="bs-kicker">11.5　·　轨道分组</div><h2 class="bs-title">先分两侧，再各自排序</h2>
<p class="bs-copy">星标 4 充当基准。让右指针先找比它小的数，左指针再找比它大的数。两者未相遇时，交换找到的一对。</p>
<div class="pivot-original">${original.map(v=>`<span>${v}</span>`).join('')}</div>
<p class="bs-copy">当两个指针相遇，把基准换到相遇处。哪些星标还需要继续排序？</p>
<div class="field-art rocket"></div>`
const right=`<h2 class="bs-title">哪一格已经确定？</h2>
<div data-text-ignore class="pivot-lab">
<div class="pivot-label"></div><div class="pivot-array">${row(original)}</div>
<div role="status"></div>
${actions([['back','上一步'],['next','下一步'],['reset','重来']])}
</div>`
function render(root:HTMLElement,n:number){
  const done=n===frames.length-1
  const {a,i,j,note}=frames[n]
  root.dataset.frame=String(n)
  root.querySelector('.pivot-label')!.textContent=`第 ${n+1} / ${frames.length} 步　·　i = ${i}　j = ${j}`
  root.querySelectorAll<HTMLButtonElement>('.pivot-array button').forEach((b,k)=>{
    b.textContent=String(a[k])
    b.disabled=!done
    b.classList.toggle('pivot',!done&&a[k]===4)
    b.dataset.pointer=done?'':i===j&&i===k?'i,j':i===k?'i':j===k?'j':''
  })
  root.querySelector<HTMLButtonElement>('[data-field-key=back]')!.disabled=n===0
  root.querySelector<HTMLButtonElement>('[data-field-key=next]')!.disabled=done
  root.querySelector('[role=status]')!.textContent=note
}

function balance(index:number){
  return `<div class="pivot-weights">${original.map((_,k)=>`<b class="${index===k?'pivot':''}">${k+1}</b>`).join('')}</div>
  <div class="pivot-branches"><span style="flex:${index}"></span><span style="flex:${6-index}"></span></div>
  <div>左侧 ${index} 个　·　右侧 ${6-index} 个</div>`
}
export const sortLesson:Lesson={
  section,
  prepare(body){
    const player=body.querySelector<HTMLElement>('[data-block="blk-64cf567d796ee615"]')!
    pair(player,'pivot',section,left,right)
    render(body.querySelector('.pivot-lab')!,0)
    const anchor=body.querySelector<HTMLElement>('[data-block="blk-0be387149208ea63"]')!
    pair(anchor,'balance',section,`<div class="bs-kicker">有序输入　·　固定取首项</div>
      <h2 class="bs-title">只剩一条长链</h2>${balance(0)}
      <p class="bs-copy">每轮取到最小值，剩余规模从 6 递减到 1。普通递归实现的调用深度为 O(n)，总时间为 O(n²)。</p> <div class="field-art rover"></div>`,
      `<h2 class="bs-title">换一个基准</h2><div class="balance-lab" data-text-ignore>
      <div class="balance-state">${balance(3)}</div>
      ${actions([['pivot0','首项 1'],['pivot3','中点 4'],['pivot6','末项 7']])}
      <div role="status">这次分成两组，各有 3 个。如果每轮都均衡，递归深度为 O(log n)。</div></div>
      <div class="field-art rocket"></div>`)
  },
  click(b){
    const key=b.dataset.fieldKey!
    const panel=b.closest<HTMLElement>('.balance-lab')
    if(panel){
      const index=Number(key.slice(5))
      panel.querySelector('.balance-state')!.innerHTML=balance(index)
      panel.querySelector('[role=status]')!.textContent=index===3?'左右各 3 个。每轮接近对半时，总时间为 O(n log n)。':'一侧为空，另一侧还有 6 个。反复出现这种划分会退化为 O(n²)。'
      return
    }
    const lab=b.closest<HTMLElement>('.pivot-lab')!
    const n=Number(lab.dataset.frame)
    if(key.startsWith('pick')){
      const correct=Number(key.slice(4))===frames[n].i
      b.classList.toggle('pivot',correct)
      lab.querySelector('[role=status]')!.textContent=correct?'正确！4 已归位。其他元素还要分别在左右子数组中排序。':'这轮只保证基准归位。再找找两个指针相遇的地方。'
    }else render(lab,key==='reset'?0:n+(key==='next'?1:-1))
  }
}
