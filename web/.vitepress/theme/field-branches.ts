import {studio} from './field-studio'
import {treeDiagram} from './field-nodes'

const base='chapter_tree/'
const leaves=studio({
  section:base+'binary_tree',anchor:'blk-e3c615d1b1b617d7',id:'leafhunt',label:'7.1　·　轨道分岔',art:'ring-art',
  title:'谁在航线尽头？',lead:'从根站出发，沿连线向下巡检。没有子节点的站点叫叶节点。点亮所有叶节点，再换一棵树，看它们是否总在同一层。',
  tip:'判断时只数向下的分支。一个站点即使连着父节点，也可能是叶节点。',
  task:'找出所有叶节点',actions:[['swap','换一棵']],
  update(root,key){
    let [mode,mask]=(root.dataset.value||'0,0').split(',').map(Number)
    if(key==='swap'){mode=1-mode;mask=0}
    const tree=mode?[1,2,3,null,null,6,7]:[1,2,3,4,5,6]
    const tips=tree.flatMap((v,i)=>v&&!tree[2*i+1]&&!tree[2*i+2]?[i]:[])
    let note='点击没有子节点的站点。'
    if(key.startsWith('at')){
      const i=Number(key.slice(2))
      if(tips.includes(i)){mask|=1<<i;note='它没有子节点。继续找其余的叶节点。'}
      else note=`${tree[i]} 号站还有 ${tree.slice(2*i+1,2*i+3).filter(Boolean).length} 条向下的分支。`
    }
    const marked=tips.filter(i=>mask&(1<<i))
    root.dataset.value=[mode,mask].join(',')
    return [treeDiagram(tree,marked,true)+`已标记 ${marked.length} / ${tips.length}`,marked.length===tips.length?'全部找到！叶节点是 '+tips.map(i=>tree[i]).join('、')+'。':note]
  }
})
const index=studio({
  section:base+'array_representation_of_tree',anchor:'blk-52a6c3bc343e59d6',id:'treeindex',label:'7.3　·　轨道索引',art:'relay-art',
  title:'空位也有坐标',lead:'数组下标从 0 开始。若父节点在 i，左、右子节点就在 2i + 1 和 2i + 2。B 的右边空着，C 的两个孩子该放在哪里？',
  tip:'点选节点对照下标。再把空位挤掉，检查公式是否还会为 F 找到原来的父节点。',
  task:'把树装进数组',actions:[['pack','挤掉空位'],['restore','保留空位']],
  update(root,key){
    const tree=['A','B','C','D',null,'F','G']
    let [compact,i]=(root.dataset.value||'0,5').split(',').map(Number)
    if(key==='pack'){compact=1;i=5}
    if(key==='restore')compact=0
    if(key.startsWith('at'))i=Number(key.slice(2))
    root.dataset.value=[compact,i].join(',')
    const cells=compact?tree.filter(Boolean):tree,j=cells.indexOf(tree[i])
    const parent=cells[Math.floor((j-1)/2)],actual=tree[Math.floor((i-1)/2)]
    return [treeDiagram(tree,[i],true)+`<div class="branch-array">${cells.map((v,k)=>`<span class="${k===j?'lit':''}">${v||'∅'}<small>${k}</small></span>`).join('')}</div>`,
      !i?'A 在下标 0，是根节点。':parent!==actual?`错位！${tree[i]} 移到下标 ${j}，按公式会认 ${parent} 为父节点，实际父节点是 ${actual}。`:`${tree[i]} 在下标 ${j}。按公式找到父节点 ${parent}，下标为 ${Math.floor((j-1)/2)}。`]
  }
})
const search=studio({
  section:base+'binary_search_tree',anchor:'blk-75cab35171253933',id:'bstpath',label:'7.4　·　搜索路线',art:'rover',
  title:'下一站，左还是右？',lead:'从根节点开始寻找 6。目标比当前值小就向左，比当前值大就向右。如果走到空位，就在这里插入。',
  tip:'切换到 10 再走一次。命中已有节点时无需插入。两次操作各比较了几个节点？',
  task:'选择搜索方向',actions:[['left','向左'],['right','向右'],['swap','换目标']],
  update(root,key){
    let [target,i]=(root.dataset.value||'6,0').split(',').map(Number)
    if(key==='swap'){target=target===6?10:6;i=0}
    const tree=[8,4,12,2,null,10,14]
    let note='比较目标与金色节点的大小。'
    const value=tree[i]
    if(value!==null&&value!==target&&(key==='left'||key==='right')){
      if((value>target)===(key==='left')){i=i*2+(key==='left'?1:2);note='方向正确。再比较一次。'}
      else note=`${target} ${target>value?'>':'<'} ${value}，应往${target>value?'右':'左'}走。`
    }
    if(tree[i]===null){tree[i]=target;note='比较 2 次后遇到空位，已插入 6，成为 4 的右孩子。'}
    else if(tree[i]===target)note='比较 3 次，找到 10，无需重复插入。'
    root.dataset.value=[target,i].join(',')
    return [treeDiagram(tree,[i])+`目标 ${target}　·　当前 ${tree[i]}`,note]
  }
})
const rotations=studio({
  section:base+'avl_tree',anchor:'blk-e72c411ef028dc81',id:'balance',label:'7.5　·　轨道平衡',art:'ridge',
  title:'旋转，恢复平衡',lead:'金色节点是这一步的旋转中心。左旋让右孩子上升，右旋让左孩子上升。让 20 成为根，并保持中序序列不变。',
  tip:'直线形只需一次旋转。折线形要先旋转子树，再旋转根节点。切换树形，试完四种情况。',
  task:'把 20 转到根部',actions:[['left','左旋'],['right','右旋'],['swap','换树']],
  update(root,key){
    const cases=[
      {name:'左左',tree:[30,20,null,10],steps:['right']},
      {name:'右右',tree:[10,null,20,null,null,null,30],steps:['left']},
      {name:'左右',tree:[30,10,null,null,20],steps:['left','right']},
      {name:'右左',tree:[10,null,30,null,null,20],steps:['right','left']}
    ]
    let [mode,t]=(root.dataset.value||'0,0').split(',').map(Number)
    if(key==='swap'){mode=(mode+1)%4;t=0}
    const c=cases[mode]
    const frame=(step:number)=>step===c.steps.length?[20,10,30]:step?cases[mode-2].tree:c.tree
    const old=frame(t)
    let note='观察 20 在旋转中心的哪一边。'
    if(t<c.steps.length&&(key==='left'||key==='right')){
      if(key===c.steps[t]){t++;note='折线已变成直线。接着旋转根节点。'}
      else note='这个方向没有可上升的孩子。试试另一个方向。'
    }
    const done=t===c.steps.length
    root.dataset.value=[mode,t].join(',')
    return [treeDiagram(frame(t),[t===0&&mode>=2?mode-1:0],false,old)+`${c.name}型　·　已旋转 ${t} 次`,
      done?'已平衡。中序仍为 10、20、30，根的平衡因子为 0。':note]
  }
})
export const branchesLessons=[leaves,index,search,rotations]
