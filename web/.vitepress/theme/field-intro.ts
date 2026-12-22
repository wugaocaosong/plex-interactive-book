
import type {Lesson} from './field-lessons'
import {control,pair} from './field-pair'
import {controls,replacePlate,showOriginal} from './field-inline'

const daily='chapter_introduction/algorithms_are_everywhere'
const theory='chapter_introduction/what_is_dsa'
const status=(message:string)=>`<div role="status">${message}</div>`
const alphabet='acfhkmnpqrtz'
function dictionary(root:HTMLElement,key:string){
  let l=Number(root.dataset.lo||0),r=Number(root.dataset.hi||11)
  const m=Math.floor((l+r)/2)
  const expected=alphabet[m]<'r'?'later':alphabet[m]>'r'?'earlier':'match'
  let reply=''
  if(key==='reset'){l=0;r=11;root.dataset.found=''}
  else if(!root.dataset.found){
    if(key!==expected)reply='比较字母表中的先后顺序，再试一次。'
    else if(expected==='later')l=m+1
    else if(expected==='earlier')r=m-1
    else root.dataset.found='yes'
  }
  Object.assign(root.dataset,{lo:l,hi:r})
  const mid=Math.floor((l+r)/2)
  root.querySelector('.fi-letters')!.innerHTML=[...alphabet].map((c,i)=>`<b class="${i===mid?'lit':i<l||i>r?'dim':''}">${c}</b>`).join('')
  root.querySelector('[role=status]')!.textContent=root.dataset.found?'找到 r！每次排除的都是不可能的页。':reply||`中点是 ${alphabet[mid]}。目标 r 在哪边？`
}
function cards(root:HTMLElement,key:string){
  const hand=[2,6,9],draw=[5,1,7]
  let step=key==='reset'?0:Number(root.dataset.step||0)
  function insert(){const p=hand.findIndex(v=>v>draw[step]);return p<0?hand.length:p}
  for(let i=0;i<step;i++){ const p=hand.findIndex(v=>v>draw[i]); hand.splice(p<0?hand.length:p,0,draw[i]) }
  let note=''
  if(key!=='reset'&&step<draw.length){
    if(Number(key.slice(3))===insert()){ hand.splice(insert(),0,draw[step]);step++ }
    else note='左右两边都要保持升序。'
  }
  root.dataset.step=String(step)
  const row=root.querySelector('.fi-cards')!
  const gap=(i:number)=>step===draw.length?'':`<button type="button" aria-label="位置 ${i+1}" data-field-key="gap${i}">+</button>`
  row.innerHTML=hand.map((n,i)=>gap(i)+`<b>${n}</b>`).join('')+gap(hand.length)
  root.querySelector('[role=status]')!.textContent=step===draw.length?'全部有序。每插入一张，有序区就扩大一格。':note+`点 + 插入 ${draw[step]}。`
}
function coins(root:HTMLElement,key:string){
  let special=root.dataset.variant==='test'
  if(key==='swap')special=!special
  root.dataset.variant=special?'test':'normal'
  const goal=special?6:31,options=special?[4,3,1]:[20,10,5,1]
  const used:number[]=key==='reset'||key==='swap'?[]:JSON.parse(root.dataset.used||'[]')
  let rest=goal-used.reduce((a,b)=>a+b,0)
  if(key==='undo'&&used.length)rest+=used.pop()!
  if(key.startsWith('coin')){
    const n=Number(key.slice(4))
    if(n<=rest&&options.includes(n)){used.push(n);rest-=n}
  }
  root.dataset.used=JSON.stringify(used)
  root.querySelector('.fi-coins')!.innerHTML=options.map(n=>control('coin'+n,String(n))).join('')
  root.querySelectorAll<HTMLButtonElement>('.fi-coins button').forEach(b=>b.disabled=Number(b.textContent)>rest)
  root.querySelector('[data-field-key=swap]')!.textContent=special?'回到 31 元':'换面额试试'
  root.querySelector('[role=status]')!.textContent=rest?`找零 ${goal} 元　已付 ${goal-rest} 元　还差 ${rest} 元`:
    `共 ${used.length} 枚。`+(special?(used.length===2?'3 + 3 比先取 4 少一枚。':'先取 3，能用更少的枚数吗？'):used.length===3?'刚好三枚。换面额后还适用吗？':'试试优先取不超过余额的最大面额。')
}
export const dailyLesson:Lesson={
  section:daily,
  prepare(body){
    const example=body.querySelector('[data-block="blk-3e121608e6ea920e"]')!
    example.innerHTML='<strong>例一：查字典</strong>。按拼音检字时，先用读音的首字母定位。下面的索引按字母顺序排列，试着找到 r。'
    example.insertAdjacentHTML('afterend',`<div class="field-inline" data-field-page="${daily}" data-exercise="letters" data-block="daily-letters" data-text-ignore><div class="fi-letters"></div>${status('')}${controls(['earlier','前半'],['match','命中'],['later','后半'],['reset','重来'])}</div>`)
    dictionary(body.querySelector('[data-exercise=letters]')!,'reset')
    replacePlate(body,'blk-5bab4783b8b2ec1a',daily,'cards',`<div class="fi-cards"></div>${status('')}`)
    cards(body.querySelector('[data-exercise=cards]')!,'reset')
    replacePlate(body,'blk-92d327acb8c99140',daily,'coins',`<div class="fi-coins"></div>${status('')}${controls(['undo','撤回'],['swap','换面额试试'])}`)
    coins(body.querySelector('[data-exercise=coins]')!,'reset')
  },
  click(button){
    if(showOriginal(button))return
    const root=button.closest<HTMLElement>('[data-exercise]')!
    const action=root.dataset.exercise==='letters'?dictionary:root.dataset.exercise==='cards'?cards:coins
    action(root,button.dataset.fieldKey!)
  }
}

function rover(root:HTMLElement,key:string){
  let path=root.dataset.path||''
  const end=Number(root.dataset.end||5)
  if(key==='change'){root.dataset.end=end===5?'3':'5';path=''}
  if(key==='reset')path=''
  if(key==='undo')path=path.slice(0,-1)
  const goal=Number(root.dataset.end||5)
  const stopped=path.endsWith('s')
  let message=''
  if(key==='fuzzy')message='“走一会儿”没有指定距离。请换成明确的指令。'
  if(!stopped&&key==='stop')path+='s'
  if(!stopped&&key==='go'){
    if(path.length===4)message='已经到轨道尽头。请停止或撤回。'
    else path+='g'
  }
  root.dataset.path=path
  const pos=1+path.replace('s','').length
  root.querySelectorAll<HTMLElement>('.fi-track span').forEach((el,i)=>{
    el.classList.toggle('tower',i+1===goal)
    el.classList.toggle('roving',i+1===pos)
  })
  root.querySelector('.fi-program')!.textContent=path?[...path].map(c=>c==='s'?'停':'→').join('　'):'等待指令'
  root.querySelector('[role=status]')!.textContent=path.endsWith('s')?(pos===goal?`到达第 ${goal} 格并停止。换个目标，试试原指令。`:`停在第 ${pos} 格，目标在第 ${goal} 格。撤回再试。`):message||`小车在第 ${pos} 格，目标在第 ${goal} 格。`
  root.querySelectorAll<HTMLButtonElement>('[data-field-key=go],[data-field-key=stop],[data-field-key=fuzzy]').forEach(b=>b.disabled=path.endsWith('s'))
}
export const conceptLesson:Lesson={
  section:theory,
  prepare(body){
    const anchor=body.querySelector<HTMLElement>('[data-block="blk-7dace2f931f12699"]')!
    body.querySelector('[data-block="blk-49ea325f6271d708"] li:last-child')!.textContent='每一步都有明确含义。确定性算法在相同输入和运行条件下给出相同结果。随机算法还会使用随机选择。'
    body.querySelector('[data-block="blk-92a23ac0ecd26c89"]')!.textContent='试着用积木拼一座电台。零件的形状和接口限制了连接方式，说明书则把组装过程拆成可执行的步骤。'
    pair(anchor,'rover',theory,`<div class="bs-kicker">1.2　·　月面导航</div><h2 class="bs-title">把指令说清楚</h2>
    <p class="bs-copy">“往前走一会儿”很难执行。探测车只认识两条指令：前进一格、停止。它从第 1 格出发，目标是电台。</p>
    <div class="field-art rover"></div><p class="bs-copy">到站后，别忘了发出停止指令。换一座电台，哪些步骤需要改变？</p>`,
    `<h2 class="bs-title">抵达电台</h2><div class="fi-rover" data-text-ignore>
    <div class="fi-track">${[1,2,3,4,5].map(n=>`<span>${n}</span>`).join('')}</div>
    ${controls(['go','前进一格'],['fuzzy','走一会儿'],['stop','停止'])}
    <div class="fi-program"></div>${status('')}${controls(['undo','撤回'],['change','换电台'],['reset','重来'])}</div>`)
    rover(body.querySelector('.fi-rover')!,'reset')
    replacePlate(body,'blk-87b71f6bfc0ef01a',theory,'structure',`<strong>读取第 4 个站点</strong><div class="fi-routes"><svg viewBox="0 0 300 95" aria-hidden="true"><path class="direct" d="M30 66 Q150 -35 270 66"/><path class="links" d="M30 66H270"/></svg><b>1</b><b>2</b><b>3</b><b>4</b></div>${controls(['array','数组'],['chain','单链表'])}${status('从首地址或头节点出发，比较定位过程。')}`)
    replacePlate(body,'blk-d75e8b037d9f08be',theory,'blocks',`<strong>“先装底座，再接天线”对应什么？</strong><div aria-hidden="true" class="fi-satellite"></div>${controls(['data','输入'],['method','算法'],['result','输出'])}${status('想想它描述的是零件、步骤还是成品。')}`)
  },
  click(button){
    if(showOriginal(button))return
    const key=button.dataset.fieldKey!
    const root=button.closest<HTMLElement>('.fi-rover,.field-inline')!
    if(root.classList.contains('fi-rover'))return rover(root,key)
    root.dataset.choice=key
    const answers:Record<string,string>={array:'下标 3 → 直接定位，地址为首地址 + 3 × 元素大小。',chain:'头节点 → 第 2 站 → 第 3 站 → 第 4 站。沿链接走 3 次。',data:'输入是底座和天线这些零件。再选一次。',method:'正确，安装顺序给出了从零件到成品的操作步骤。',result:'输出是组装完成的电台。再选一次。'}
    root.querySelector('[role=status]')!.textContent=answers[key]||'请选择上面的选项。'
  }
}
