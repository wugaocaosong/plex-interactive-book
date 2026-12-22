import {studio} from './field-studio'
import {treeDiagram} from './field-nodes'
const base='chapter_backtracking/'
const fork=studio({
  section:base+'backtracking_algorithm',anchor:'blk-30333b81f44e36ed',id:'canyon',label:'13.1　·　月谷探路',art:'rover',
  title:'此路不通，退回一步',lead:'探测车从 S 出发，沿向下的分支寻找电台。点选下一站，抵达叶节点才能探测到信号。走进死路，就沿来路退回。',
  tip:'金色节点组成当前路径。撤回时只删除最后一站，分岔之前的选择仍然保留。',
  task:'寻找信号源',actions:[['back','撤回']],
  update(root,key){
    const nodes=['S','A','B','C','D','E','F']
    const path:number[]=JSON.parse(root.dataset.value||'[0]')
    if(key==='back'&&path.length>1)path.pop()
    let note='从当前站选择一个直接相连的子节点。'
    const i=path[path.length-1]
    if(key.startsWith('at')){
      const j=Number(key.slice(2))
      if(Math.floor((j-1)/2)===i)path.push(j)
      else note='不能跨越分支。先撤回到共同的分岔口。'
    }
    root.dataset.value=JSON.stringify(path)
    const end=path[path.length-1]
    return [treeDiagram(nodes,path,true)+path.map(p=>nodes[p]).join(' → '),end===5?'发现电台！当前路径 S → B → E。':end>=3?'这里没有信号，撤回一步再试其他分支。':note]
  }
})
function choices(sum:boolean){
  return studio({
    section:base+(sum?'subset_sum_problem':'permutations_problem'),anchor:sum?'blk-701bc61b49815803':'blk-3e5dde25cc74d91b',
    id:sum?'totalnine':'permute',label:sum?'13.3　·　子集和':'13.2　·　全排列',art:sum?'belt-art':'ring-art',
    title:sum?'刚好凑齐九格':'三站能排几条路线？',
    lead:sum?'能源包有 3、4、5 三种规格，每种都能重复选择。请找出总量恰好为 9 的所有组合。':'依次访问 1、2、3 三座星站，每站只能去一次。改变访问顺序，找出全部六种排列。',
    tip:sum?'为避免重复，下一包不能小于上一包。总量超过 9 后再加正数只会更大，因此可以剪枝。':'撤回最后一步，刚才用过的站点就可以重新选择。想改变第二站，需要连续退回几步？',
    task:sum?'组装能源包':'登记不同路线',actions:[['back','退一步'],['clear','清路径']],
    update(root,key){
      let [path,answers]=JSON.parse(root.dataset.value||'[[],[]]') as [number[],string[]]
      const vals=sum?[3,4,5]:[1,2,3],limit=sum?2:6
      if(key==='back')path.pop()
      if(key==='clear')path=[]
      const total=()=>path.reduce((a,b)=>a+b,0),done=()=>sum?total()===9:path.length===3
      const reason=(n:number)=>sum?(n<path[path.length-1]?'保持非降序，避免重复组合。':total()+n>9?'超过目标，可以剪掉这个分支。':''):path.includes(n)?'这座站已经在路径中，退回后才能再选。':''
      let note='选择下一项。灰色表示当前不可用。'
      if(key.startsWith('pick')&&!done()){
        const v=Number(key.slice(4))
        if(reason(v))note=reason(v)
        else path.push(v)
      }
      if(done()){
        const result=path.join(sum?'+':'')
        if(!answers.includes(result))answers.push(result)
        note=answers.length===limit?'全部找到！共 '+limit+' 种。':'已登记。可以退一步或清路径，继续寻找。'
      }else if(vals.every(reason))note='没有可继续的选择，撤回上一步。'
      root.dataset.value=JSON.stringify([path,answers])
      const buttons=vals.map(v=>`<button type="button" data-field-key="pick${v}" class="${reason(v)||done()?'blocked':''}">${v}</button>`).join('')
      return [`<div class="bt-path">${path.join(sum?' + ':' → ')||'待选择'}${sum?' = '+total():''}</div><div class="fi-actions">${buttons}</div>已登记 ${answers.length} / ${limit}<br>${answers.join('　')||'—'}`,note]
    }
  })
}
const queens=studio({
  section:base+'n_queens_problem',anchor:'blk-79fe0cb715732500',id:'queens',label:'13.4　·　四皇后',art:'journal',
  title:'下一枚放哪里？',lead:'从最上面一行开始，每行放一枚皇后。两枚皇后不能同列，也不能在同一条对角线上。点亮的行是本轮候选。',
  tip:'两格的行差和列差绝对值相等，就在同一条对角线上。若整行都被排除，退回上一行换一个位置。',
  task:'找到两种布局',actions:[['back','退一行'],['clear','清棋盘']],
  update(root,key){
    let [q,answers]=JSON.parse(root.dataset.value||'[[],[]]') as [number[],string[]]
    if(key==='back')q.pop()
    if(key==='clear')q=[]
    const conflict=(col:number)=>q.findIndex((c,r)=>c===col||Math.abs(c-col)===q.length-r)
    let note='点击当前行的空格。× 表示已有皇后能攻击该格。'
    if(key.startsWith('cell')&&q.length<4){
      const i=Number(key.slice(4)),col=i%4,r=conflict(col)
      if(Math.floor(i/4)!==q.length)note='请先完成第 '+(q.length+1)+' 行。'
      else if(r>=0)note=`和第 ${r+1} 行的皇后${q[r]===col?'同列':'在同一条对角线上'}，换一格试试。`
      else q.push(col)
    }
    if(q.length===4){
      const answer=q.join('')
      if(!answers.includes(answer))answers.push(answer)
      note=answers.length===2?'两种布局全部找到！它们互为镜像。':'找到一种布局。清棋盘保留记录，再找另一种。'
    }else if([0,1,2,3].every(c=>conflict(c)>=0))note='整行都被攻击。退一行，换一个分支。'
    root.dataset.value=JSON.stringify([q,answers])
    const cells=Array.from({length:16},(_,i)=>{
      const r=Math.floor(i/4),c=i%4,current=r===q.length
      const mark=q[r]===c?'♛':current&&conflict(c)>=0?'×':''
      return `<button type="button" class="${(r+c)%2?'dark':''} ${current?'live':''}" aria-label="第 ${r+1} 行第 ${c+1} 列 ${mark}" data-field-key="cell${i}">${mark}</button>`
    }).join('')
    return [`<div class="bt-board">${cells}</div>已发现 ${answers.length} / 2`,note]
  }
})
export const traceLessons=[fork,choices(false),choices(true),queens]
