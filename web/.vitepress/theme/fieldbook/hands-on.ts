// Independent practice is never graded as a response to the printed task.
export const controls=['time_complexity','array','stack','queue','bubble_sort','selection_sort','insertion_sort','binary_search'] as const
export type Practice=typeof controls[number]
export type State={items:string[],focus:number,scale:number,lo:number,hi:number,held?:number}
export type Result={state:State,note:string,success:boolean}

export function start(key:Practice):State{
  const items = key==='array'?['4','7','9']:key==='binary_search'?['2','5','7','9','12']:key==='insertion_sort'?['2','5','3']:key==='selection_sort'?['3A','3B','1']:['3','1','2']
  if(key==='stack'||key==='queue')items.splice(0,items.length,'A','B')
  return {items,focus:-1,scale:3,lo:0,hi:items.length-1}
}

const index=(v:string)=> Number(v.replace(/\D/g,''))
export function act(key:Practice,current:State,op:string):Result{
  const state=op==='reset'?start(key):{...current,items:[...current.items]}
  const {items,lo,hi}=state
  const finish=(note:string,success=true)=>({state,note,success})
  if(op==='reset')return finish('')
  if(key==='time_complexity'){
    const k=Math.min(8,Math.max(1,index(op)))
    state.scale=k
    return finish('规模 '+2**k+'　·　逐项 '+2**k+' 次，减半到 1 需 '+k+' 次')
  }
  if(key==='array'){
    const pos=index(op)
    if(pos>3)return finish('下标越界',false)
    state.focus=pos
    if(op.startsWith('index'))return finish('下标 '+pos+'　·　'+(items[pos]?'元素 '+items[pos]:'空位'))
    state.items=['4','7','9']
    state.items.splice(pos,0,'5')
    return finish('在下标 '+pos+' 插入 5，右移 '+(3-pos)+' 个元素')
  }
  if(key==='stack'||key==='queue'){
    const stack=key==='stack'
    if(op==='push'){
      if(items.length>=5)return finish('已满。先取出一件货物。',false)
      const next='ABCDE'.split('').find(letter=>!items.includes(letter))!
      items.push(next)
      state.focus=items.length-1
      return finish(next+(stack?' 进入栈顶':' 加入队尾'))
    }
    if(!items.length)return finish(stack?'栈已空':'队列已空',false)
    const popped=stack?items.pop():items.shift()
    state.focus=stack?items.length-1:0
    return finish((stack?'从栈顶取出 ':'从队首取出 ')+popped+'，还剩 '+items.length+' 件')
  }
  if(key==='binary_search'){
    const mid=Math.floor((lo+hi)/2)
    if(items[mid]==='9')return finish('找到 9，下标是 '+mid)
    const left=Number(items[mid])>9
    if((op==='left')!==left)return finish(items[mid]+(left?' 大于':' 小于')+' 9。再想想方向。',false)
    if(left)state.hi=mid-1
    else state.lo=mid+1
    state.focus=Math.floor((state.lo+state.hi)/2)
    return finish(items[state.focus]==='9'?'找到 9，下标是 '+state.focus:'新区间 ['+state.lo+', '+state.hi+']')
  }
  const to=index(op)
  if(to>=items.length)return finish('请在数字上松开。',false)
  if(state.held===undefined){
    state.held=to
    state.focus=to
    return finish(key==='insertion_sort'?'再选一个插入位置':'再选一个交换对象')
  }
  const from=state.held
  state.held=undefined
  state.focus=-1
  if(from===to)return finish('')
  if(key==='bubble_sort'&&Math.abs(from-to)!==1)return finish('冒泡排序只能交换相邻元素。',false)
  if(key==='insertion_sort')items.splice(to,0,...items.splice(from,1))
  else [items[from],items[to]]=[items[to],items[from]]
  const ordered=items.every((item,i)=>!i||index(items[i-1])<=index(item))
  return finish(ordered?'已排成升序　'+items.join('、'):'当前顺序　'+items.join('、'))
}
