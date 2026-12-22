import {studio} from './field-studio'
import {sequence,type Frame} from './field-sequence'
const base='chapter_greedy/'
const coins=studio({
  section:base+'greedy_algorithm',anchor:'blk-2231a7211441c6d5',id:'market',label:'15.1　·　月球集市',art:'rover',
  title:'每次选最大，一定好吗？',lead:'用面值 1、7、10 的硬币凑齐 14 元。每种硬币不限数量。先观察每步都拿最大可用面额的结果，再试着用更少的硬币完成付款。',
  tip:'想证明一个策略并非总是最优，只需找到一个反例。要证明它总是最优，则需要更充分的理由。',
  task:'挑战五枚硬币',actions:[['one','1'],['seven','7'],['ten','10'],['back','撤回']],
  update(root,key){
    const a:number[]=JSON.parse(root.dataset.value||'[]')
    const amount:Record<string,number>={one:1,seven:7,ten:10}
    if(key==='back')a.pop()
    let rest=14-a.reduce((x,y)=>x+y,0),note='试试先取 7 元。'
    if(amount[key]){
      if(amount[key]>rest)note='超出剩余金额，请换一枚或撤回。'
      else{a.push(amount[key]);rest-=amount[key];note='还差 '+rest+' 元。'}
    }
    root.dataset.value=JSON.stringify(a)
    const row=(list:number[])=>`<div class="gr-tray">${list.map(v=>`<b>${v}</b>`).join('')}</div>`
    return ['贪心方案 · 5 枚'+row([10,1,1,1,1])+'你的方案 · '+a.length+' 枚'+row(a),rest?note:a.length===2?'仅用两枚。7 + 7 优于先拿 10 的方案。':'已付清。重来一次，试试只用两枚。']
  }
})
const goods=studio({
  section:base+'fractional_knapsack_problem',anchor:'blk-14d79f64c65c1e7c',id:'fraction',label:'15.2　·　分数背包',art:'belt-art',
  title:'剩余空间也有价值',lead:'货舱能装 5 千克。每批材料可按重量切分，价值按比例计算。点选一批，就尽量装入这批材料。试着使总价值最大。',
  tip:'比较每千克的价值。甲重 4 千克，价值 12。乙重 3 千克，价值 15。丙重 6 千克，价值 18。',
  task:'选择装载顺序',actions:[['back','撤回']],
  update(root,key){
    const order:number[]=JSON.parse(root.dataset.value||'[]')
    const goods=[[4,12],[3,15],[6,18]]
    if(key==='back')order.pop()
    let space=5,total=0,note='先算每千克价值，再决定选哪批。'
    function load(i:number){
      const [w,v]=goods[i],take=Math.min(space,w)
      space-=take;total+=take*v/w
      note=`装入 ${'甲乙丙'[i]} 批 ${take} 千克，每千克价值 ${v/w}。`
    }
    order.forEach(load)
    if(space&&key.startsWith('lot')){
      const i=Number(key.slice(3))
      if(order.includes(i))note='这批材料已经用完。'
      else{order.push(i);load(i)}
    }
    root.dataset.value=JSON.stringify(order)
    const view=goods.map(([w,v],i)=>`<button type="button" data-field-key="lot${i}">${'甲乙丙'[i]}<br>${w} 千克<br>价值 ${v}</button>`).join('')
    return [`<div class="fi-actions">${view}</div><div class="gr-gauge"><i style="width:${(5-space)*20}%"></i></div>余量 ${space} 千克　·　总价值 ${total}`,space?note:total===21?'已达最大价值 21。装满乙后，甲、丙任选一批取 2 千克。':'已满。试试优先选每千克价值最高的乙。']
  }
})
function waterFrames(){
  const a=[2,7,4,8,3,6],frames:Frame[]=[]
  let l=0,r=a.length-1,best=0
  while(l<r){
    const h=Math.min(a[l],a[r]),w=r-l,area=h*w
    best=Math.max(best,area)
    const bars=a.map((v,i)=>`<rect x="${20+52*i}" y="${182-18*v}" width="10" height="${18*v}" fill="${i===l||i===r?'#ce8f2a':'#527ea7'}"/><text x="${25+52*i}" y="${174-18*v}" text-anchor="middle" fill="currentColor">${v}</text>`).join('')
    const plot=`<svg viewBox="0 0 310 192" role="img" aria-label="左板 ${a[l]}，右板 ${a[r]}，间隔 ${w}"><rect class="gr-water" x="${25+52*l}" y="${182-18*h}" width="${52*w}" height="${18*h}" fill="#479eee" opacity=".45"/>${bars}<path d="M10 182H300" stroke="currentColor"/></svg>${w} × ${h} = ${area}　·　最大 ${best}`
    const left=a[l]<a[r]
    frames.push({view:plot,ask:'保留当前纪录。下一步向内移动哪块板？',answer:left?'left':'right',hint:'保留短板只会缩小宽度，水位也不会更高。请移动短板。'})
    if(left)l++
    else r--
  }
  frames.push({view:frames[1].view,ask:`最大容量是 ${best}。最优两板高度为 7 和 6，间隔为 4。`,answer:'',hint:''})
  return frames
}
const water=sequence({
  section:base+'max_capacity_problem',anchor:'blk-c78b37b820a70f4f',id:'reservoir',label:'15.3　·　蓄水实验',art:'ridge',
  title:'哪两块板装水最多？',lead:'相邻板间距为 1。金色标出容器两端，短板决定水位。容量等于两板间距乘以水位。每次把短板向内移一格。',
  tip:'向内走一定会损失宽度。只有放弃当前短板，才可能用更高的水位补回损失。',
  task:'移动短板',actions:[['left','左板右移'],['right','右板左移']],frames:waterFrames()
})
const cut=studio({
  section:base+'max_product_cutting_problem',anchor:'blk-562fcd23fbd4f7b5',id:'cutrope',label:'15.4　·　切分乘积',art:'journal',
  title:'最后四格怎么分？',lead:'把长度 10 切成至少两段，每段长度为正整数。点击分界线切开或接回，比较各段长度的乘积。',
  tip:'试试 3、3、3、1，再把最后的 3 和 1 换成 2 和 2。为什么余下 4 时，不应该再切出一个 3？',
  task:'点选切口',actions:[['three','先切三个 3']],
  update(root,key){
    let mask=Number(root.dataset.value||0)
    if(key==='three')mask=(1<<3)|(1<<6)|(1<<9)
    if(key.startsWith('cut'))mask^=1<<Number(key.slice(3))
    root.dataset.value=String(mask)
    const parts:number[]=[]
    let last=0
    for(let i=1;i<=10;i++)if(i===10||(mask&(1<<i))){parts.push(i-last);last=i}
    const product=parts.reduce((a,b)=>a*b,1)
    const rope=Array.from({length:9},(_,i)=>`<button type="button" data-field-key="cut${i+1}" aria-pressed="${!!(mask&(1<<(i+1)))}">${i+1}</button>`).join('')
    return [`<div class="gr-rope">${rope}</div>${mask?parts.join(' × ')+' = '+product:'尚未切分'}`,product===36?'达到最大乘积 36。最后四格保留整段或切成 2 和 2 都可以。':mask?'每个数字代表切口左侧的总长度。再点一次可接回。':'先试着在第 3 格和第 6 格后各切一刀。']
  }
})
export const greedLessons=[coins,goods,water,cut]
