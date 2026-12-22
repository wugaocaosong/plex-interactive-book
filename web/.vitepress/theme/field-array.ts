
const controls=(key:string, label:string, disabled=false)=>`<button type="button" data-cargo="${key}" ${disabled?'disabled':''}>${label}</button>`
const values=[1,3,2,5,4]
const cells=(nums:number[],focus:number,clickable=false)=>`<div class="cargo-cells" style="--slots:${nums.length}">${nums.map((n,i)=>`<div class="${focus===i?'cargo-active':''}">${clickable?controls('slot'+i,String(n)):`<b>${n||'空'}</b>`}<small>${i}</small></div>`).join('')}</div>`

export function cargoPair(train:string){
  return [`<div class="bs-kicker">04　·　月面货运站</div><h2 class="bs-title">先移动哪一格？</h2>
    <p class="bs-copy">把 3 插入下标 1。车尾有一个空位，原来的 2、5、4 都要向右移一格。</p>
    <div class="ai-yard">${train}</div>
    <p class="bs-copy">先复制 2 和先复制 4，会得到同样的结果吗？试过两种顺序，再翻页验证。</p>`,
    `<h2 class="bs-title">覆盖实验</h2>
    <div class="cargo-lab" data-cargo-lab="copy" data-text-ignore>
      <div class="cargo-incoming">3 ↓</div>
      <div class="cargo-state">${cells([1,2,5,4,0],1)}</div>
      <div class="cargo-buttons">${controls('forward','从左向右 →')}${controls('reverse','← 从右向左')}</div>
      <div role="status">选择复制顺序，观察写入时哪一个旧值会消失。</div>
      <div class="cargo-buttons">${controls('back','上一步',true)}${controls('advance','下一步',true)}${controls('reset','重来')}</div>
    </div>`]
}

function copyStep(root:HTMLElement,key:string){
  let step=Number(root.dataset.step||0)
  if(key==='forward'||key==='reverse'){root.dataset.order=key;step=1}
  if(key==='reset'){step=0;delete root.dataset.order}
  if(key==='back')step--
  if(key==='advance')step++
  if(step<0||step>4)return
  const forward=root.dataset.order==='forward'
  const nums=[1,2,5,4,0]
  let dest=1
  for(let i=0;i<step;i++){
    dest=i===3?1:forward?i+2:4-i
    nums[dest]=i===3?3:nums[dest-1]
  }
  root.dataset.step=String(step)
  root.querySelector('.cargo-state')!.innerHTML=cells(nums,dest)
  root.querySelectorAll<HTMLButtonElement>('[data-cargo]').forEach(b=>{
    const k=b.dataset.cargo
    if(k==='forward'||k==='reverse')b.setAttribute('aria-pressed',String(root.dataset.order===k))
    if(k==='back')b.disabled=!step
    if(k==='advance')b.disabled=!root.dataset.order||step===4
  })
  root.querySelector('[role=status]')!.textContent=!step?'选择复制顺序，观察写入时哪一个旧值会消失。':
    step===4?forward?'写入 3 后，5 和 4 都丢了。试试先把 4 复制到空位。':'写入 3，原有四件货物全部保留。':
    `a[${dest}] = a[${dest-1}]。`+(forward?(step===1?'5 还没搬走就被 2 覆盖了！':'读到了刚刚写入的 2，错误继续传递。'):'原值已在右侧留有副本，下一格可以安全写入。')
}

const plates:Record<string,string>={
  'blk-114ccd6f92554acc':'index','blk-ae060044abbf33b3':'address',
  'blk-cba806ffb70a654b':'insert','blk-7edc7e239881e17e':'delete'
}
function draw(kind:string,index=-1){
  const nums=[...values]
  let note='点选一格，查看元素和下标的关系。'
  if(kind==='index'&&index>=0)note=`下标 ${index} 对应第 ${index+1} 格，a[${index}] = ${nums[index]}。`
  if(kind==='address')note=index<0?'首地址 1000，每格 4 字节。选一格计算地址。':`1000 + ${index} × 4 = ${1000+4*index}，读出 ${nums[index]}。`
  if(kind==='delete'){
    note='点选要删除的元素，观察后面的数据如何左移。'
    if(index>=0){nums.splice(index,1);nums.push(0);note=`删除 ${values[index]}，左移 ${4-index} 格。末格不再计入有效长度。`}
  }
  if(kind==='insert'){
    note='选择插入位置，比较满载时的移位代价。'
    if(index>=0){nums.splice(index,0,8);nums.pop();note=`插入 8，右移 ${4-index} 格。未扩容，原末尾的 4 丢失。`}
  }
  if(kind==='grow'){
    note=index<0?'原有 5 格。选择新容量，观察搬运成本。':`新容量 ${index}，复制 5 次，余下 ${index-5} 格。`
    while(nums.length<index)nums.push(0)
  }
  const editable=kind!=='grow' && (index<0 || (kind!=='delete' && kind!=='insert'))
  return cells(nums,index,editable)+`<div role="status">${note}</div>`
}
export function decorateCargo(body:HTMLElement){
  for(const figure of body.querySelectorAll<HTMLElement>('figure[data-block]')){
    const kind=plates[figure.dataset.block!]
    const image=figure.querySelector('img')
    if(!kind||!image)continue
    const lab=document.createElement('div')
    lab.dataset.cargoLab=kind
    lab.dataset.textIgnore=''
    lab.className='cargo-inline'
    lab.innerHTML=`<div class="cargo-state">${draw(kind)}</div>${controls('reset','重置')}`
    const original=document.createElement('button')
    original.type='button'
    original.textContent='查看原图'
    original.dataset.cargo='original'
    image.hidden=true
    lab.append(original)
    figure.prepend(lab)
  }
  const access=body.querySelector('[data-block="blk-07c0e6ce6bb78046"]')
  access?.insertAdjacentHTML('beforebegin',`<section data-paper-break="before" data-block="cargo-offset" class="cargo-inline" data-cargo-lab="offset">
    <h2 class="paper-rule">反向定位 · 哪一格？</h2>
    <p>探测器要读取地址 1012。已知首地址为 1000，每个整数占 4 字节。请点选目标元素。</p>
    <div data-text-ignore>${cells(values,-1,true)}<div role="status">先求字节差，再换算为下标。</div>${controls('reset','重置')}</div>
    <div class="cargo-land"></div></section>`)
  const heading=body.querySelector('[data-block="blk-9df1e7e3580052ff"]')
  heading?.nextElementSibling?.insertAdjacentHTML('afterend',`<div data-block="cargo-capacity" class="cargo-inline" data-cargo-lab="grow" data-text-ignore><div class="cargo-state">${draw('grow')}</div>${controls('slot6','扩到 6 格')}${controls('slot8','扩到 8 格')}${controls('reset','重置')}</div>`)
  const rewrite=(id:string,text:string)=>{
    const p=body.querySelector('[data-block="'+id+'"]')
    if(p)p.textContent=text
  }
  rewrite('blk-8d465d5de003944c','可以逐项赋值，也可以显式填 0。默认值取决于语言和存储方式。')
  rewrite('blk-211a593d75c90841','上面的货运实验预留了一格。若数组已满，又坚持在原空间直接右移并插入，尾部元素就会丢失。要保留所有元素，应先扩容。')
}
export function handleCargo(target:HTMLElement){
  const button=target.closest<HTMLButtonElement>('button[data-cargo]')
  const root=button?.closest<HTMLElement>('[data-cargo-lab]')
  if(!button||!root)return false
  const key=button.dataset.cargo!
  const kind=root.dataset.cargoLab!
  if(key==='original')root.closest('figure')?.querySelector('img')?.click()
  else if(kind==='offset'){
    const i=Number(key.slice(4))
    root.querySelectorAll('.cargo-cells > div').forEach((el,j)=>el.classList.toggle('cargo-active',i===j))
    root.querySelector('[role=status]')!.textContent=key==='reset'?'先求字节差，再换算为下标。':i===3?'正确！(1012 − 1000) ÷ 4 = 3，读出 5。':`这格的地址是 ${1000+4*i}，再试一次。`
  }
  else if(kind==='copy')copyStep(root,key)
  else {
    const state=root.querySelector('.cargo-state')!
    state.innerHTML=draw(kind,key==='reset'?-1:Number(key.slice(4)))
    if(key.startsWith('slot'))state.querySelector<HTMLButtonElement>('[data-cargo="'+key+'"]')?.focus({preventScroll:true})
  }
  return true
}
