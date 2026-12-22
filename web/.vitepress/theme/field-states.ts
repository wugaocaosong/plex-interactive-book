import {studio} from './field-studio'
import {sequence,type Frame} from './field-sequence'
const base='chapter_dynamic_programming/'
function options(numbers:number[]){
  return `<div class="fi-actions">${numbers.map(n=>`<button type="button" data-field-key="num${n}">${n}</button>`).join('')}</div>`
}
function stairs(cost:boolean){
  const fees=[0,2,6,1,5,2],a=cost?[0,2]:[1,1],frames:Frame[]=[]
  function draw(){
    return `<div class="dp-stairs">${fees.map((fee,i)=>`<div style="height:${40+i*12}%" class="${i===a.length?'gold':''}">${cost?'<small>+'+fee+'</small>':''}<b>${a[i]??'?'}</b><small>${i} 阶</small></div>`).join('')}</div>`
  }
  for(let i=2;i<6;i++){
    const p=a[i-2],q=a[i-1],v=cost?Math.min(p,q)+fees[i]:p+q
    const nums=[v+1,v-1,v].sort((x,y)=>x-y)
    if(i%2)nums.push(nums.shift()!)
    frames.push({view:draw()+options(nums),answer:'num'+v,ask:'第 '+i+' 阶的'+(cost?'最小累计代价':'走法数')+'是多少？',hint:cost?`先取 ${p} 和 ${q} 中的较小值，再加 ${fees[i]}。`:`两种最后一步互斥，把 ${p} 和 ${q} 相加。`})
    a.push(v)
  }
  frames.push({view:draw(),ask:cost?'最小代价为 5。路线 0 → 1 → 3 → 5。':'到第 5 阶共有 8 种走法。',answer:'',hint:''})
  return frames
}
const steps=sequence({section:base+'intro_to_dynamic_programming',anchor:'blk-79319b1e40344fc0',id:'stepcount',label:'14.1　·　登台观测',
  title:'走到第五阶',lead:'每次可以跨一阶或两阶。站在第 0 阶不动也算一种方案。到第 1 阶只有一种走法。接下来逐阶填写走法数。',
  tip:'到达第 i 阶的最后一步来自第 i−1 阶或第 i−2 阶。两类走法互不重叠，可以直接相加。',task:'累计走法',frames:stairs(false)})
const costs=sequence({section:base+'dp_problem_features',anchor:'blk-c218ce42f10a5d37',id:'stepcost',label:'14.2　·　能量消耗',art:'ridge',
  title:'换个目标，还要相加吗？',lead:'现在只求最少耗能。仍可跨一阶或两阶。每格上方是落脚所需能量，中间填到达这一级的最小累计代价。',
  tip:'只要到达同一阶，后续可走的路线就相同。保留较省能量的到达方式，再加上本阶费用。',task:'选最小代价',frames:stairs(true)})
function gridFrames(){
  const cost=[2,4,3,1,5,2,4,1,3],dp=[2],frames:Frame[]=[]
  function draw(){
    return `<div class="dp-map">${cost.map((v,i)=>`<b class="${i===dp.length?'gold':i<dp.length?'filled':''}"><small>+${v}</small>${dp[i]??'?'}</b>`).join('')}</div>`
  }
  for(let i=1;i<9;i++){
    const left=i%3?dp[i-1]:Infinity,up=i>=3?dp[i-3]:Infinity
    frames.push({view:draw(),answer:left<up?'left':'up',ask:`第 ${Math.floor(i/3)+1} 行第 ${i%3+1} 列，从哪里进入更省？`,hint:!isFinite(left)?'第一列只能从上方进入。':!isFinite(up)?'第一行只能从左边进入。':'比较两个已填的累计值，不要只比较单格费用。'})
    dp.push(Math.min(left,up)+cost[i])
  }
  frames.push({view:draw(),ask:`最小路径和为 ${dp[8]}。沿左列向下，再沿底行向右。`,answer:'',hint:''})
  return frames
}
const path=sequence({section:base+'dp_solution_pipeline',anchor:'blk-e8db9da8a849de82',id:'minroute',label:'14.3　·　月面路径',art:'rover',
  title:'每格从哪里来？',lead:'从左上到右下，只能向右、向下走。每格小字是本格费用，大字记录从起点到这里的最小路径和。起点的费用也计算在内。',
  tip:'按行填写金色格子。先选累计路径和较小的上方或左方邻居，再加上进入本格的费用。',task:'选择前一格',actions:[['left','从左边'],['up','从上方']],frames:gridFrames()})
const packs=studio({section:base+'unbounded_knapsack_problem',anchor:'blk-56436413a0795cfc',id:'repeatpack',label:'14.5　·　完全背包',art:'belt-art',
  title:'同一件仪器能装几次？',lead:'着陆器容量仍为 4，每件仪器重 2、价值 3。这次仓库能提供任意多件。选择更新方向，再逐格更新最大价值。',
  tip:'计算容量 4 时，如果读到了本轮更新后的容量 2，就相当于允许再装一件。回看上一节，比较两种限制。',
  task:'更新同一行',actions:[['up','正序'],['down','倒序'],['next','更新']],
  update(root,key){
    let [mode,t]=(root.dataset.value||'0,0').split(',').map(Number)
    if(key==='up'||key==='down'){mode=key==='up'?1:2;t=0}
    if(mode&&key==='next')t=Math.min(3,t+1)
    root.dataset.value=[mode,t].join(',')
    const order=mode===1?[2,3,4]:[4,3,2],dp=[0,0,0,0,0]
    for(const j of order.slice(0,t))dp[j]=Math.max(dp[j],dp[j-2]+3)
    const j=order[t]
    return [`<div class="branch-array">${dp.map((v,i)=>`<span class="${(i===j||t===3&&i===4)&&mode?'lit':''}">${v}<small>容量${i}</small></span>`).join('')}</div>dp[j] = max(dp[j], dp[j−2] + 3)`,
      !mode?'选择方向。每次切换方向都会清零。':t===3?(mode===1?'最大价值 6。正序允许取两件，符合完全背包要求。':'只得到 3。倒序读到旧值，无法重复取用。'):`下一格容量 ${j}，将读取容量 ${j-2} 的价值 ${dp[j-2]}。`]
  }
})
function edits(){
  const s='ab',t='acb',dp=[[0,1,2,3],[1],[2]],frames:Frame[]=[]
  function draw(){
    return `<div class="dp-edit">${['','∅',...t].map(c=>'<b>'+c+'</b>').join('')}${dp.map((row,i)=>`<b>${i?s[i-1]:'∅'}</b>${Array.from({length:4},(_,j)=>`<span class="${row[j]===undefined&&j===row.length&&dp[i-1].length===4?'gold':''}">${row[j]??'·'}</span>`).join('')}`).join('')}</div>`
  }
  for(let i=1;i<=s.length;i++)for(let j=1;j<=t.length;j++){
    const same=s[i-1]===t[j-1],p=dp[i-1][j],q=dp[i][j-1],r=dp[i-1][j-1],v=same?r:1+Math.min(p,q,r)
    frames.push({view:draw()+options([0,1,2,3]),answer:'num'+v,ask:`把 ${s.slice(0,i)} 变为 ${t.slice(0,j)}，最少几步？`,hint:same?'末字符相同，沿用左上角的值。':`取上、左、左上三个数 ${p}、${q}、${r} 的最小值，再加 1。`})
    dp[i].push(v)
  }
  frames.push({view:draw(),answer:'',hint:'',ask:'编辑距离为 1。在 a 和 b 之间插入 c 即可。'})
  return frames
}
const edit=sequence({section:base+'edit_distance_problem',anchor:'blk-ad60730fe4d09b03',id:'edittable',label:'14.6　·　电文修订',art:'journal',
  title:'补回丢失的字符',lead:'收到 ab，目标是 acb。每次插入、删除或替换一个字符都算一步。行表示原文前缀，列表示目标前缀，∅ 表示空串。',
  tip:'末字符相同就沿用左上角。不同则比较删除、插入和替换对应的上、左、左上三个格子，取最小值加一。',task:'填编辑距离表',frames:edits()})
export const statesLessons=[steps,costs,path,packs,edit]
