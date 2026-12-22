
import type { Lesson } from './field-lessons'
import { pair,control } from './field-pair'

const section='chapter_tree/binary_tree_traversal'
const names=['前序','中序','后序','层序']
const positions=[[50,16],[26,50],[74,50],[14,84],[38,84],[62,84],[86,84]]
const links=positions.slice(1).map(([x,y],i)=>{
  const [a,b]=positions[Math.floor(i/2)]
  return `<line x1="${a}" y1="${b*.64}" x2="${x}" y2="${y*.64}"/>`
}).join('')


function route(mode:number){
  const steps:{node:number,stack:number[]}[]=[]
  function visit(n:number,path:number[]){
    if(n>7)return
    const stack=[...path,n]
    if(mode===0)steps.push({node:n,stack})
    visit(n*2,stack)
    if(mode===1)steps.push({node:n,stack})
    visit(n*2+1,stack)
    if(mode===2)steps.push({node:n,stack})
  }
  if(mode!==3)visit(1,[])
  else{
    const queue=[1]
    while(queue.length){
      const node=queue.shift()!
      if(node<4)queue.push(2*node,2*node+1)
      steps.push({node,stack:[...queue]})
    }
  }
  return steps
}

function listing(mode:number){
  const lines=['walk(n.left)','walk(n.right)']
  lines.splice(mode,0,'out.append(n.val)')
  const code=mode===3?['q = deque([root])','while q:','    n = q.popleft()','    out.append(n.val)','    if n.left: q.append(n.left)','    if n.right: q.append(n.right)']:
    ['def walk(n):','    if n is None: return',...lines.map(l=>'    '+l)]
  return code.map(line=>`<div class="${line.includes('out.')?'record-line':''}">${line}</div>`).join('')
}
const tabs=names.map((title,i)=>control('mode'+i,title)).join('')
const left=`<div class="bs-kicker">07　·　巡检记录</div>
<h2 class="bs-title">什么时候记录节点？</h2>
<div data-text-ignore class="orbit-info">
  <div class="orbit-rule"></div><div class="orbit-code"></div>
  <div class="orbit-stack"></div>
</div><div class="field-art observatory"></div>`
const right=`<h2 class="bs-title">下一个记录谁？</h2>
<div class="orbit-lab" data-text-ignore>
 <div class="bs-actions">${tabs}</div>
 <div class="orbit-tree"><svg viewBox="0 0 100 64" preserveAspectRatio="none" aria-hidden="true">${links}</svg>
 ${positions.map(([x,y],i)=>`<button type="button" data-field-key="node${i+1}" style="left:${x}%;top:${y}%">${i+1}</button>`).join('')}</div>
 <div class="orbit-path"></div><div role="status"></div>
 <div class="bs-actions">${control('back','上一步')}${control('hint','提示')}${control('reset','重来')}</div>
</div>`

function render(root:HTMLElement,mode:number,count:number,feedback=''){
  const steps=route(mode)
  const visited=steps.slice(0,count).map(s=>s.node)
  const current=steps[count-1]
  const stack=current?.stack??(mode===3?[1]:[])
  const rule=['先记录根，再走左、右子树。','走完左子树再记录根，最后走右子树。','左右子树都走完，最后才记录根。','取出队首，记录后让左右孩子依次入队。'][mode]
  for(const panel of root.querySelectorAll<HTMLElement>('.orbit-info')){
    panel.querySelector('.orbit-rule')!.textContent=names[mode]+'　'+rule
    panel.querySelector('.orbit-code')!.innerHTML=listing(mode)
    panel.querySelector('.orbit-stack')!.textContent=(mode===3?'入队后 · 队首在左':'记录时 · 栈顶在右')+'　'+(stack.join(' → ')||'空')
  }
  for(const lab of root.querySelectorAll<HTMLElement>('.orbit-lab')){
    Object.assign(lab.dataset,{mode,count})
    lab.querySelectorAll<HTMLButtonElement>('[data-field-key^=mode]').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===mode)))
    lab.querySelectorAll<HTMLButtonElement>('.orbit-tree button').forEach((b,i)=>{
      const order=visited.indexOf(i+1)
      b.classList.toggle('visited',order!==-1)
      b.classList.toggle('current',current?.node===i+1)
      b.setAttribute('aria-label',`节点 ${i+1}${order<0?'':'，第 '+(order+1)+' 个记录'}`)
    })
    lab.querySelector('.orbit-path')!.textContent='已记录　'+(visited.join(' → ')||'—')
    lab.querySelector('[role=status]')!.textContent=feedback||(count===7?'巡检完成。切换顺序，比较根节点的位置。':rule)
    lab.querySelector<HTMLButtonElement>('[data-field-key=back]')!.disabled=!count
    lab.querySelector<HTMLButtonElement>('[data-field-key=hint]')!.disabled=count===7
  }
}

export const treeLesson:Lesson={
  section,
  prepare(body){
    const heading=body.querySelector<HTMLElement>('[data-block="blk-a4fd7ede5d82095d"]')!
    pair(heading,'orbit',section,left,right)
    render(body,0,3)
    const original=body.querySelector<HTMLElement>('[data-block="blk-6a9c7843660c52a1"]')!
    original.dataset.paperBreak='before'
    original.textContent='切换到前序。上面的后序代码在两次递归之后记录节点。把记录语句移到两次递归之前，再观察下面的前序过程。'
    const code=body.querySelector<HTMLElement>('[data-block="blk-2b085a9f9407978a"]')!
    code.textContent='后序遍历示例。先递归处理左右子树，返回后再把根节点写入结果。'
    body.querySelector('[data-block="blk-24a7f07da15b30c4"] figcaption')!.textContent='二叉树的前序、中序、后序遍历'
  },
  click(button,root){
    const key=button.dataset.fieldKey!
    const lab=button.closest<HTMLElement>('.orbit-lab')!
    const mode=Number(lab.dataset.mode),count=Number(lab.dataset.count)
    const next=route(mode)[count]
    if(key.startsWith('mode'))render(root,Number(key.slice(4)),0)
    else if(key==='reset')render(root,mode,0)
    else if(key==='back')render(root,mode,Math.max(0,count-1))
    else if(!next)return
    else if(key==='hint')render(root,mode,count,'下一站在 '+(next.node===1?'根节点。':Math.floor(next.node/2)+' 号的'+(next.node%2?'右':'左')+'侧。'))
    else if(key==='node'+next.node)render(root,mode,count+1)
    else render(root,mode,count,mode===0&&key==='node2'&&count===3?'返回 2 不等于再次记录它。还有哪棵子树没走？':names[mode]+'顺序下还没轮到它。试试提示。')
  }
}
