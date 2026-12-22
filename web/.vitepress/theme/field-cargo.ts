import {sequence,type Frame} from './field-sequence'
import {treeDiagram} from './field-nodes'
const base='chapter_sorting/'
const original=[4,2,5,1,3]
function tiles(values:(number|string)[],lit:number[]=[]){
  return `<div class="sc-tiles">${values.map((v,i)=>`<b class="${lit.includes(i)?'gold':''}">${v}</b>`).join('')}</div>`
}
function bars(a:number[],active:number[],fixed:number[],prev:number[],pick=false){
  return `<div class="sc-bars">${a.map((v,i)=>{
    const tag=pick?'button':'b'
    return `<${tag} ${pick?'type="button" data-field-key="pick'+i+'"':''} class="${active.includes(i)?'focus':fixed.includes(i)?'sorted':''}" style="--v:${v};--dx:${(prev.indexOf(v)-i)*125}%">${v}</${tag}>`
  }).join('')}</div>`
}
function finish(view:string,ask:string):Frame{return {view,ask,answer:'',hint:''}}
function compare(mode:'select'|'bubble'|'insert'){
  const a=original.slice(),frames:Frame[]=[]
  let prev=a.slice()
  for(let k=0;k<a.length-1;k++){
    const sorted=a.map((_,i)=>i).slice(0,k)
    if(mode==='select'){
      const i=a.indexOf(Math.min(...a.slice(k)))
      frames.push({view:bars(a,[],sorted,prev,true)+'第 '+(k+1)+' 轮',ask:'点击蓝色区最小的货箱，把它换到本轮起点。',answer:'pick'+i,hint:'只看蓝色区。即使最小值已在起点，也要选中它。'})
      prev=a.slice()
      ;[a[k],a[i]]=[a[i],a[k]]
    }else if(mode==='bubble'){
      for(let i=0;i<a.length-1-k;i++){
        const flip=a[i]>a[i+1]
        frames.push({view:bars(a,[i,i+1],a.map((_,j)=>j).slice(a.length-k),prev)+'第 '+(k+1)+' 轮',ask:`比较 ${a[i]} 和 ${a[i+1]}。需要交换吗？`,answer:flip?'flip':'stay',hint:flip?'左边更大，需要交换。':'已经从小到大，保留顺序。'})
        prev=a.slice()
        if(flip)[a[i],a[i+1]]=[a[i+1],a[i]]
      }
    }else{
      const n=k+1,v=a[n],first=a.slice(0,n).findIndex(x=>x>v),i=first<0?n:first
      const gaps=Array.from({length:n+1},(_,j)=>`<button type="button" data-field-key="gap${j}">${j}</button>`).join('')
      frames.push({view:bars(a,[n],[...sorted,k],prev)+`<div class="fi-actions">${gaps}</div>`,ask:`把 ${v} 插入左侧有序区。选择插入后的下标。`,answer:'gap'+i,hint:'从下标 0 开始，找到第一个更大的数。若没有，留在原位。'})
      prev=a.slice()
      a.splice(n,1);a.splice(i,0,v)
    }
  }
  frames.push(finish(bars(a,[],[0,1,2,3,4],prev),'排序完成。结果为 '+a.join('、')+'。'))
  return frames
}
const stability=sequence({
  section:base+'sorting_algorithm',anchor:'blk-e220b6a0f39fd586',id:'stability',label:'11.1　·　货物登记',art:'belt-art',
  title:'同号货物，谁先到？',lead:'按数字升序摆放货物。甲、乙的编号都是 2，甲先抵达。只看数字，两种排列都正确。再看它们的先后次序。',
  tip:'稳定排序保证相同键的记录保持原来的相对顺序。一个反例就能否定稳定性，单个成功示例不能证明稳定性。',
  task:'检查相对次序',actions:[['yes','保持'],['no','改变']],
  frames:[['2乙','2甲'],['2甲','2乙']].map((pair,i)=>({view:'抵达顺序'+tiles(['2甲','2乙',1],[0,1])+'排序结果'+tiles([1,...pair],[1,2]),ask:'甲、乙原来的顺序是否保持？',answer:i?'yes':'no',hint:'只比较甲和乙，甲原本在乙之前。'})).concat(finish(tiles([1,'2甲','2乙']),'判断正确。第一组颠倒了甲乙，第二组保留了顺序。'))
})
const select=sequence({section:base+'selection_sort',anchor:'blk-6d0811b40becbafc',id:'minimum',label:'11.2　·　选择排序',art:'belt-art',
  title:'每轮选出最小箱',lead:'在尚未整理的蓝色区里，找到最小的货箱，和蓝色区第一箱交换。左侧浅色区里的货物已经归位。',
  tip:'第一轮结束后，1 到了最左边。注意 4 原来的位置发生了什么变化。',task:'选中最小值',frames:compare('select')})
const bubble=sequence({section:base+'bubble_sort',anchor:'blk-ccafdd5b274b5ce0',id:'adjacent',label:'11.3　·　冒泡排序',art:'rover',
  title:'只看相邻的两箱',lead:'每轮从左向右扫描。金色标出正在比较的一对，左边更大时交换，其他情况保持原位。',
  tip:'第一轮结束后，最大的箱子会落在最右边。本次使用基础版本，完整走完四轮。',task:'相邻交换',actions:[['flip','交换'],['stay','保持']],frames:compare('bubble')})
const insertion=sequence({section:base+'insertion_sort',anchor:'blk-e6da2299d25a8faa',id:'insertbox',label:'11.4　·　插入排序',art:'repair-art',
  title:'给新货箱留位置',lead:'最初只有左侧第一箱有序。为金色货箱选择位置，比它大的已排序货物依次右移，腾出一个空位。',
  tip:'下标从 0 开始。每一轮都会让有序区扩大一格，区内元素以后仍可能移动。',task:'选插入下标',frames:compare('insert')})
function merge(){
  const a=[1,4,7],b=[2,3,6],out:number[]=[],frames:Frame[]=[]
  while(a.length||b.length){
    const left=!b.length||(a.length>0&&a[0]<=b[0])
    frames.push({view:`<div class="sc-tracks"><div>左轨${tiles(a,[0])}</div><div>右轨${tiles(b,[0])}</div></div>↓　输出${tiles([...out,...Array(6-out.length).fill('·')])}`,ask:'取较小的队首。若有一边已空，继续取另一边。',answer:left?'left':'right',hint:'每条轨道只比较最前面的一箱，不能跳着取。'})
    out.push((left?a:b).shift()!)
  }
  frames.push(finish(tiles(out),'归并完成。每箱只进入输出序列一次。'))
  return frames
}
const mergeLab=sequence({section:base+'merge_sort',anchor:'blk-e83bfe0903b751ff',id:'tworails',label:'11.6　·　归并排序',art:'belt-art',
  title:'合并两条有序轨道',lead:'两条轨道内部都已排好。每次取走较小的队首，追加到输出末尾。若编号相等，优先取左轨来保持稳定性。',
  tip:'如果两边共 n 箱，合并只需按顺序处理这 n 箱。分治过程会在每一层重复这种合并。',task:'谁先出轨？',actions:[['left','取左'],['right','取右']],frames:merge()})
function heapFrames(){
  const a=[5,4,3,1,2],frames:Frame[]=[]
  let old=a.slice()
  for(let n=a.length;n>1;n--){
    const view=(i:number,size:number)=>treeDiagram(a.slice(0,size),[i],true,old)+tiles(a,a.map((_,k)=>k).slice(size))
    function exchange(i:number,j:number){old=a.slice();[a[i],a[j]]=[a[j],a[i]]}
    frames.push({view:view(0,n),ask:'点击堆尾节点，让最大值与它交换并退出堆。',answer:'at'+(n-1),hint:'堆尾是最下一层最右侧的节点。'})
    exchange(0,n-1)
    let i=0
    while(2*i+1<n-1){
      const l=2*i+1,j=l+1<n-1&&a[l+1]>a[l]?l+1:l
      if(a[i]>=a[j])break
      frames.push({view:view(i,n-1),ask:'恢复大顶堆。点击较大的孩子，与金色节点交换。',answer:'at'+j,hint:'选择当前节点的较大孩子。已退出的尾段无需调整。'})
      exchange(i,j);i=j
    }
  }
  frames.push(finish(tiles(a),'全部归位。每次取出的最大值都放在剩余区间末尾。'))
  return frames
}
const heap=sequence({section:base+'heap_sort',anchor:'blk-4fbf61873bf8251a',id:'heapend',label:'11.7　·　堆排序',art:'ring-art',
  title:'让最大值退出堆',lead:'从建好的大顶堆开始。堆顶与堆尾交换，缩小堆的范围，再让新根下沉。树上只画仍在堆中的节点。',
  tip:'数组中的金色尾段已经归位。每次从当前的堆尾取走一个位置，不必另开结果数组。',task:'交换与下沉',frames:heapFrames()})

function distribution(counting:boolean){
  const a=counting?[2,0,1,2,0,2]:[.7,.2,.6,.1,.4,.8]
  const groups:number[][]=[[],[],[]],frames:Frame[]=[]
  const trays=()=>`<div class="sc-trays">${groups.map((g,i)=>`<div><strong>${counting?i:['甲','乙','丙'][i]}</strong>${counting?g.length+' 次':g.join('　')||'空'}</div>`).join('')}</div>`
  a.forEach((v,i)=>{
    const j=counting?v:Math.floor(3*v)
    frames.push({view:tiles(a,[i])+trays(),ask:counting?'为金色数字对应的计数器加一。':'给 '+v+' 选择所属的桶。',answer:'bin'+j,hint:counting?'看数值而非下标，相同数值用同一计数器。':'桶号是 3 × '+v+' 向下取整，0、1、2 对应甲、乙、丙。'})
    groups[j].push(v)
  })
  const result=groups.flatMap(g=>g.slice().sort((x,y)=>x-y))
  frames.push({view:trays(),ask:counting?'选出出现最多的数，按次数写回。':'分配完毕。哪一桶的两个数已经升序？',answer:'bin2',hint:counting?'比较三个计数器的值。':'从左到右读桶内数字，找出前小后大的一组。'})
  frames.push(finish(tiles(result)+trays(),counting?'写回完成。按值从小到大，各输出对应次数。':'桶内排序完成。按甲、乙、丙依次拼接即可。'))
  return frames
}
const buckets=sequence({section:base+'bucket_sort',anchor:'blk-c795d7a0c0a3c9ef',id:'bins',label:'11.8　·　桶排序',art:'belt-art',
  title:'先按区间分流',lead:'把 [0, 1) 等分成三个桶。甲收小于 1/3 的数，乙收从 1/3 到不足 2/3 的数，剩下的进丙。',
  tip:'桶内仍要排序。若大部分数落入同一个桶，分流能节省的工作就很少。',task:'给样本分桶',actions:[['bin0','甲'],['bin1','乙'],['bin2','丙']],frames:distribution(false)})
const counts=sequence({section:base+'counting_sort',anchor:'blk-55288641acff893c',id:'tally',label:'11.9　·　计数排序',art:'journal',
  title:'每种编号有几箱？',lead:'货箱只有 0、1、2 三种编号。每读一箱，就给对应计数器加一。最后按编号升序写回。',
  tip:'这里只排序数字。若货箱还带有姓名等信息，单凭次数无法恢复原记录，需要继续学习稳定的写回方法。',task:'逐箱计数',actions:[['bin0','0'],['bin1','1'],['bin2','2']],frames:distribution(true)})
function digits(){
  let a=[21,12,11,22,10]
  const frames:Frame[]=[]
  for(const unit of [1,10]){
    const groups:number[][]=[[],[],[]]
    a.forEach((v,i)=>{
      const digit=Math.floor(v/unit)%10,pos=unit===1?'个':'十'
      frames.push({view:tiles(a,[i])+`<div class="sc-trays">${groups.map((g,k)=>`<div><strong>${k}</strong>${g.join('　')||'空'}</div>`).join('')}</div>`,ask:`按${pos}位分配 ${v}，同桶内按进入顺序排队。`,answer:'bin'+digit,hint:'这轮只看'+pos+'位，其他位先忽略。'})
      groups[digit].push(v)
    })
    a=groups.flat()
  }
  frames.push(finish(tiles(a),'两轮完成。十位相同时，个位仍保持第一轮排好的顺序。'))
  return frames
}
const radix=sequence({section:base+'radix_sort',anchor:'blk-6cb31ae8ae6bedf2',id:'digits',label:'11.10　·　基数排序',art:'relay-art',
  title:'从个位开始分配',lead:'这批两位数只用到 0、1、2。先按个位入桶，按桶号依次收集，再按十位重复。同桶内严格先入先出。',
  tip:'观察 21 和 11 的相对位置。第一轮保留它们的先后，第二轮再按十位区分它们。',task:'两轮稳定分配',actions:[['bin0','0'],['bin1','1'],['bin2','2']],frames:digits()})
export const cargoLessons=[stability,select,bubble,insertion,mergeLab,heap,buckets,counts,radix]
