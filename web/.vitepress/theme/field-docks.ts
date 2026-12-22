import {studio} from './field-studio'

const base='chapter_stack_and_queue/'
const repair=studio({
  section:base+'stack',anchor:'blk-ba12c54be925c9d0',id:'repair',label:'5.1　·　维修记录',art:'repair-art',
  title:'维修舱的撤销键',lead:'每次维修，记录都压入左栈。撤销时，把左栈顶的记录移到右栈。重做时，方向相反。金色标出两个栈顶。',
  tip:'先执行三步，再连续撤销两步。重做时最先恢复哪一步？如果撤销后改做新的操作，旧的重做记录还在吗？',
  task:'用两个栈回放',actions:[['work','维修'],['undo','撤销'],['redo','重做']],
  update(root,key){
    const [done,redo]=JSON.parse(root.dataset.value||'[[],[]]') as [number[],number[]]
    const names=['检查天线','清理镜头','校准仪表','检测电池']
    let note='点维修写入记录，每个栈最多显示四步。'
    if(key==='work'){
      if(done.length===4)note='维修记录已满。试试撤销。'
      else{
        done.push(done.length)
        note=redo.length?'开始新的操作，重做栈已清空。':'刚压入「'+names[done.length-1]+'」，它会最先被撤销。'
        redo.length=0
      }
    }else if(key==='undo'||key==='redo'){
      const undo=key==='undo',source=undo?done:redo,target=undo?redo:done
      const item=source.pop()
      if(item===undefined)note=undo?'左栈为空，没有可撤销的记录。':'右栈为空，没有可重做的记录。'
      else{target.push(item);note=(undo?'已撤销':'已重做')+'「'+names[item]+'」。'+(source.length?'下一项是「'+names[source[source.length-1]]+'」。':'原栈已空。')}
    }
    root.dataset.value=JSON.stringify([done,redo])
    const stack=(items:number[],label:string)=>`<div><div class="fs-stack">${[...items].reverse().map(i=>`<b>${names[i]}</b>`).join('')}</div>${label} · ${items.length}</div>`
    return [`<div class="dock-stacks">${stack(done,'已执行')}${stack(redo,'可重做')}</div>`,note]
  }
})
const ring=studio({
  section:base+'queue',anchor:'blk-ee29925be10ae9e3',id:'docking',label:'5.2　·　环形队列',art:'ring-art',
  title:'回到第零格',lead:'圆环外圈是下标，内圈是信号编号。金色标出队首。队首在 4 号位，已有 A 和 B 两条信号。新信号 C 应该写到哪儿？',
  tip:'队列未满时，写入下标 =（队首下标 + 队列长度）对 6 取余。试试填满队列，再释放一个位置。',
  task:'六个信号泊位',actions:[['push','入队'],['pop','出队']],
  update(root,key){
    let [front,size,serial]=(root.dataset.value||'4,2,2').split(',').map(Number)
    const name=(n:number)=>String.fromCharCode(65+n%26)
    let note='下一条是 C。先算一算 (4 + 2) % 6。'
    if(key==='push'){
      if(size===6)note='队列已满。请先出队，避免覆盖队首。'
      else{note=`${name(serial)} 写入下标 ${(front+size)%6}。队首位置不变。`;serial++;size++}
    }else if(key==='pop'){
      if(!size)note='队列为空，无法出队。'
      else{note=`${name(serial-size)} 先离开。队首下标从 ${front} 移到 ${(front+1)%6}。`;front=(front+1)%6;size--}
    }
    root.dataset.value=[front,size,serial].join(',')
    const nodes=Array.from({length:6},(_,i)=>{
      const angle=i*Math.PI/3,x=Math.sin(angle),y=-Math.cos(angle),offset=(i-front+6)%6
      return `<circle cx="${150+73*x}" cy="${115+73*y}" r="21" fill="${offset===0&&size?'#f7cf78':offset<size?'#1e4480':'var(--atlas-tint)'}" stroke="var(--atlas-blue)"/><text x="${150+73*x}" y="${121+73*y}" fill="${offset>=size?'currentColor':offset?'white':'#162e56'}">${offset<size?name(serial-size+offset):'·'}</text><text x="${150+104*x}" y="${120+104*y}" font-size="14" fill="currentColor">${i}</text>`
    }).join('')
    return [`<svg viewBox="0 0 300 230" role="img" aria-label="环形队列，队首下标 ${front}，长度 ${size}" text-anchor="middle"><circle cx="150" cy="115" r="73" fill="none" stroke="#b68b43" stroke-width="5"/>${nodes}<text x="150" y="121" fill="currentColor">${size} / 6</text></svg>${size?'队首 '+name(serial-size):'空队列'}　·　${size===6?'已满':'待入队 '+name(serial)}`,note]
  }
})
const belt=studio({
  section:base+'deque',anchor:'blk-6a3bcbc99c02767d',id:'conveyor',label:'5.3　·　双向队列',art:'belt-art',
  title:'从哪端取货？',lead:'货物 A、B 已在传送带上，接下来是 C、D。让它们全部上带，再按 C、B、A、D 的顺序取走。左边是队首，右边是队尾。',
  tip:'先看目标的第一个和最后一个字母。怎样安排 C 和 D，才能拿走 C 后立刻拿走 B？',
  task:'双向调度',actions:[['head','左入'],['tail','右入'],['first','左出'],['last','右出']],
  update(root,key){
    let [line,out,stock]=(root.dataset.value||'AB,,CD').split(',')
    let note='先安排 C 和 D 的位置。'
    if(key==='head'||key==='tail'){
      if(!stock)note='已全部上带。选择一端出货。'
      else{
        line=key==='head'?stock[0]+line:line+stock[0]
        stock=stock.slice(1)
        note=stock?'下一箱是 D。':'从左端或右端取出 C。'
      }
    }else if(key==='first'||key==='last'){
      if(stock)note='先让 C 和 D 全部上带。'
      else if(line){
        out+=key==='first'?line[0]:line.slice(-1)
        line=key==='first'?line.slice(1):line.slice(0,-1)
        note='下一箱要取 '+'CBAD'[out.length]+'。'
      }
    }
    if(!'CBAD'.startsWith(out))note='取货顺序偏离目标，重来再试。'
    if(out==='CBAD')note='调度成功！可以从两端取货，最后一箱从哪端取都一样。'
    root.dataset.value=[line,out,stock].join(',')
    const view=[...line].map(c=>`<b>${c}</b>`).join('')
    return [`目标　C B A D<div class="dock-belt">${view||'已清空'}</div>已取　${out||'—'}`,note]
  }
})
export const docksLessons=[repair,ring,belt]
