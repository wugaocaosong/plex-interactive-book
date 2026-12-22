import {studio} from './field-studio'

const base='chapter_graph/'
const names=[...'ABCD']
const diamond=['AB','AC','BD','CD']
const points=[[50,17],[16,50],[84,50],[50,83]]
const neighbours=(v:string,edges=diamond)=>names.filter(w=>edges.includes([v,w].sort().join('')))
function sky(edges:string[],selected:string,trail=''){
  const links=edges.map(edge=>{
    const [[x,y],[a,b]]=[...edge].map(v=>points[names.indexOf(v)])
    return `<line x1="${x}%" y1="${y}%" x2="${a}%" y2="${b}%" stroke="${edge.includes(selected)&&selected?'#ffd47b':'#aac8ec'}"/>`
  }).join('')
  const stars=Array.from({length:72},(_,i)=>`<circle cx="${i*37%101}%" cy="${(i*i*7+12)%103}%" r="${i%6?0.7:1.4}" fill="#fff" opacity=".65"/>`).join('')
  return `<div class="sky-net"><svg aria-hidden="true">${stars}${links}</svg>${names.map((v,i)=>`<button type="button" aria-label="站点 ${v}" data-field-key="site${v}" aria-pressed="${selected===v}" class="${trail.includes(v)?'seen':''}" style="left:${points[i][0]}%;top:${points[i][1]}%">${v}</button>`).join('')}</div>`
}
function record(v:string,edges:string[]){
  const list=neighbours(v,edges)
  return `<div class="sky-row">${names.map(w=>`<span>${w}<b>${Number(list.includes(w))}</b></span>`).join('')}</div>${v} 的邻接表　${list.join('、')||'空'}`
}
const matrix=studio({
  section:base+'graph',anchor:'blk-8c978b9dec716346',id:'skymatrix',label:'9.1　·　航线图',art:'journal',
  title:'一张星图，两种记录',lead:'每座星站是一个顶点，双向航线用一条无向边表示。点一座站，读出邻接矩阵对应的一行，再看邻接表里记了谁。',
  tip:'矩阵中的 1 表示直达。试着点 B，再点 D。B 到 D 和 D 到 B 在矩阵中的位置有什么关系？',
  task:'查阅直达航线',actions:[],
  update(root,key){
    const v=key.startsWith('site')?key.slice(-1):'A'
    return [sky(diamond,v)+record(v,diamond),`${v} 行有两个 1，表示 ${v} 的度为 2。点选另一站，查看对应行。`]
  }
})
const operations=studio({
  section:base+'graph_operations',anchor:'blk-b1d8870c33aa6ea3',id:'skyedit',label:'9.2　·　航线维护',art:'relay-art',
  title:'改一条边，动几格？',lead:'选择两个不同的站点。有直达航线就撤销，没有就新增。这里不允许自环，也不重复添加同一条边。',
  tip:'试着撤掉 B—D 和 C—D。此时从 A 还能抵达 D 吗？再连通 A—D，观察 D 的邻接表。',
  task:'开通或撤销航线',actions:[['cancel','取消选择']],
  update(root,key){
    let [edges,pending,v]=JSON.parse(root.dataset.value||JSON.stringify([diamond,'','A'])) as [string[],string,string]
    if(key==='cancel')pending=''
    let note='选择第一站，再选择第二站。'
    if(key.startsWith('site')){
      v=key.slice(-1)
      if(!pending){pending=v;note=`已选 ${v}。请选择另一个端点。`}
      else if(v===pending)note='两个端点不能相同。请换一个站点。'
      else{
        const edge=[pending,v].sort().join(''),has=edges.includes(edge)
        if(has)edges=edges.filter(e=>e!==edge)
        else edges.push(edge)
        note=`${has?'已撤销':'已开通'} ${pending}—${v}。矩阵 ${pending}${v} 和 ${v}${pending} 同时改为 ${has?0:1}。`
        pending=''
      }
    }
    root.dataset.value=JSON.stringify([edges,pending,v])
    return [sky(edges,pending)+record(v,edges),note]
  }
})
function walk(start:string,dfs:boolean){
  const order:string[]=[],pending=[start],snapshots:string[]=[]
  if(dfs){
    function visit(v:string,path:string){
      order.push(v)
      snapshots.push(path+v)
      for(const w of neighbours(v))if(!order.includes(w))visit(w,path+v)
    }
    visit(start,'')
  }else{
    while(pending.length){
      const v=pending.shift()!
      order.push(v)
      for(const w of neighbours(v))if(!order.includes(w)&&!pending.includes(w))pending.push(w)
      snapshots.push(pending.join(''))
    }
  }
  return {order,snapshots}
}
const traverse=studio({
  section:base+'graph_traversal',anchor:'blk-fd9850caf1ee4bf5',id:'skywalk',label:'9.3　·　沿星图巡检',art:'ring-art',
  title:'先走近处，还是深入？',lead:'从 A 出发，邻居按字母升序检查。广度优先按出队顺序记录，深度优先在第一次进入站点时记录。点击下一站，已访问的站点无需重复点击。',
  tip:'同样从 A、B 开始，第三站会是谁？切换策略再试一次。广度优先显示待处理队列，深度优先显示当前递归路径。',
  task:'预测下一站',actions:[['mode','切换策略'],['back','撤回']],
  update(root,key){
    let [mode,n]=(root.dataset.value||'0,0').split(',').map(Number)
    if(key==='mode'){mode=1-mode;n=0}
    if(key==='back')n=Math.max(0,n-1)
    const {order,snapshots}=walk('A',Boolean(mode))
    let note=n?'继续点选下一站。':'先点击 A 站。'
    if(key.startsWith('site')&&n<order.length){
      if(order[n]===key.slice(-1)){n++;note=mode?'沿当前分支继续深入，跳过已访问站点。':'按队首顺序访问，已入队的站点不再重复入队。'}
      else note=mode?'检查当前站未访问的邻居，按字母顺序选择。':'看看等待队列中排在最前面的站点。'
    }
    const trail=order.slice(0,n),state=n?snapshots[n-1]:mode?'':'A'
    root.dataset.value=[mode,n].join(',')
    return [sky(diamond,trail[n-1]||'',trail.join(''))+`${mode?'深度优先':'广度优先'}　${trail.join(' → ')||'待出发'}<br>${mode?'递归路径':'等待队列'}　${[...state].join('　')||'空'}`,n===4?'四站均已访问。切换策略，比较第三站和第四站的先后。':note]
  }
})
export const skygraphLessons=[matrix,operations,traverse]
