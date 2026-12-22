import {studio} from './field-studio'

const base='chapter_hashing/'
const keys=[7,15,11,13,9]
function row(values:(string|number)[],y:number,focus:number){
  return values.map((value,i)=>{
    const x=(i+.5)*350/values.length
    return `<g transform="translate(${x} ${y})">
      <text y="-27" fill="currentColor" font-size="14">${i}</text>
      <rect x="-22" y="-22" width="44" height="44" rx="5" fill="var(--atlas-tint)" stroke="var(--atlas-blue)"/>
      ${value!==''?`<circle r="18" fill="${i===focus?'#f5ce7e':'#1b417a'}"/><text y="6" fill="${i===focus?'#172944':'white'}">${value}</text>`:''}
    </g>`
  }).join('')
}
const migrate=studio({
  section:base+'hash_map',anchor:'blk-8b56d3aa113d885d',id:'rehash',label:'6.1　·　信标迁移',art:'relay-art',
  title:'扩容后去哪儿？',lead:'信标编号除以桶数，余数就是桶号。上排有 5 个桶，下排有 7 个。选中信标，自己算一遍它的新位置。',
  tip:'先看 7，再看 15。一个从 2 号桶迁到 0 号桶，另一个从 0 号桶迁到 1 号桶。扩容时，要按新容量重新计算位置。',
  task:'重新分配桶号',actions:[['prev','上一个'],['next','下一个'],['all','全部']],
  update(root,key){
    const index=(Number(root.dataset.value||0)+(key==='next'?1:key==='prev'?4:0))%5
    root.dataset.value=String(index)
    const k=keys[index],all=key==='all'
    const buckets=(n:number)=>Array.from({length:n},(_,i)=>keys.find(v=>v%n===i&&(n===5||all||v===k))??'')
    const arcs=keys.filter(v=>all||v===k).map(v=>{
      const a=(v%5+.5)*70,b=(v%7+.5)*50
      return `<path d="M${a} 66 C${a} 110 ${b} 90 ${b} 149" fill="none" stroke="${k===v?'#ba7f24':'var(--atlas-blue)'}" stroke-width="${k===v?3:1.5}"/>`
    }).join('')
    return [`<svg class="beacon-plot" viewBox="0 0 350 225" role="img" aria-label="信标 ${k} 从桶 ${k%5} 迁往桶 ${k%7}" text-anchor="middle">${row(buckets(5),43,k%5)}${arcs}${row(buckets(7),194,k%7)}</svg>${k} % 5 = ${k%5}　→　${k} % 7 = ${k%7}`,
      all?'这组信标在新表中占用五个不同的桶。其他数据仍可能发生冲突。':'信标 '+k+' 的新桶号为 '+k%7+'。选择全部，检查其余信标的位置。']
  }
})
const probe=studio({
  section:base+'hash_collision',anchor:'blk-498d419a2dd82fd8',id:'tombstone',label:'6.2　·　线性探测',art:'ridge',
  title:'删除后还能找到吗？',lead:'1、6、11 除以 5 都余 1。它们依次落入下标 1、2、3。现在删除 6，比较两种做法对查找 11 的影响。',
  tip:'查找从 1 号桶开始，逐格向右探测。遇到从未使用的空位就停止，遇到删除标记则继续。',
  task:'沿途查找 11',actions:[['clear','清空 6'],['mark','标记 6'],['next','探测']],
  update(root,key){
    let [mode,step]=(root.dataset.value||'0,0').split(',').map(Number)
    if(key==='clear'||key==='mark'){mode=key==='mark'?2:1;step=0}
    if(key==='next'&&mode)step=Math.min(mode===1?2:3,step+1)
    root.dataset.value=[mode,step].join(',')
    const values=['',1,[6,'','×'][mode],11,'']
    const route=step?Array.from({length:step},(_,i)=>i+1).join(' → '):'等待探测'
    return [`<svg class="beacon-plot" viewBox="0 0 350 128" role="img" aria-label="查找路径 ${route}" text-anchor="middle">${row(values,65,step)}${step?`<path d="M105 109H${step*70+35}" stroke="#bc862c" stroke-width="3"/><circle cx="${step*70+35}" cy="109" r="6" fill="#bc862c"/>`:''}</svg>${route}`,
      !mode?'先选择删除方式。清空会留下空位，标记会留下 ×。':!step?'已删除 6。点击探测，逐格查找 11。':step===1?'1 与 11 不同。继续探测下一格。':step===3?'找到 11。删除标记保留了通往后续元素的探测路径。':mode===1?'遇到空位，提前停止。11 还在 3 号桶，却查不到了。':'遇到删除标记 ×，继续探测下一格。']
  }
})
const chains=studio({
  section:base+'hash_algorithm',anchor:'blk-456677dce6bbee25',id:'bucketline',label:'6.3　·　链式地址',art:'journal',
  title:'最长的队伍有多长？',lead:'把五张登记卡按编号除以 5 的余数分组。同一桶里的卡片按到达顺序串成链，查找时依次比较完整编号。',
  tip:'换一组编号，桶数和取余规则保持不变。查找最后一张卡时，比较次数与所在链的长度有什么关系？',
  task:'查找登记卡 21',actions:[['next','比较'],['swap','换编号']],
  update(root,key){
    let [spread,step]=(root.dataset.value||'0,0').split(',').map(Number)
    if(key==='swap'){spread=1-spread;step=0}
    const ids=spread?[5,12,13,19,21]:[1,6,11,16,21]
    const groups=Array.from({length:5},(_,i)=>ids.filter(v=>v%5===i))
    const chain=groups[1]
    if(key==='next')step=Math.min(chain.length,step+1)
    root.dataset.value=[spread,step].join(',')
    return [`<div class="beacon-lines">${groups.map((group,i)=>`<div><strong>${i}</strong>${group.map((v,j)=>`<b class="${i===1&&j===step-1?'selected':''}">${v}</b>`).join('')||'—'}</div>`).join('')}</div>已比较 ${step} 次`,
      !step?'21 % 5 = 1。从 1 号桶的第一张卡开始比较。':step===chain.length?`找到 21，共比较 ${step} 次。切换编号，观察分布对查找的影响。`:`${chain[step-1]} 与 21 的桶号相同，编号不同。继续沿链查找。`]
  }
})
export const beaconsLessons=[migrate,probe,chains]
