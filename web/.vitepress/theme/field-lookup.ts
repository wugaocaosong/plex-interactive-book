import {studio} from './field-studio'
const base='chapter_searching/'
const stars=[1,3,5,5,5,8,9]
function strip(a:number[],lo:number,hi:number,current:number){
  return `<div class="ob-strip">${a.map((v,i)=>`<span class="${i===current?'selected':i<lo||i>=hi?'out':''}">✦<b>${v}</b><small>${i}</small></span>`).join('')}</div>`
}
const insert=studio({
  section:base+'binary_search_insertion',anchor:'blk-6e850b5478e3770f',id:'lowerpoint',label:'10.2　·　观测记录',
  title:'新记录插在哪儿？',lead:'把新记录插在第一个不小于它的值之前。区间 [左, 右) 包含左端，不包含右端。金色代表中点 m。',
  tip:'若中点值小于目标，左端移到 m + 1。否则把右端移到 m。两端相遇时，插入点就确定了。',
  task:'缩小候选区间',actions:[['left','左端=m+1'],['right','右端=m'],['swap','换值']],
  update(root,key){
    let [mode,l,r]=(root.dataset.value||'0,0,7').split(',').map(Number)
    if(key==='swap'){mode=(mode+1)%3;l=0;r=7}
    const target=[5,6,10][mode],mid=Math.floor((l+r)/2)
    let note=''
    if(l<r&&(key==='left'||key==='right')){
      if(stars[mid]<target){
        if(key==='left')l=mid+1
        else note='中点太小，连同它左侧的值一起排除。'
      }else if(key==='right')r=mid
      else note='中点仍可能是插入点。把右端设为 m。'
    }
    root.dataset.value=[mode,l,r].join(',')
    const m=Math.floor((l+r)/2),a=stars.slice()
    if(l===r)a.splice(l,0,target)
    return [strip(a,l===r?0:l,l===r?a.length:r,m)+`目标 ${target}　·　区间 [${l}, ${r})`,l===r?`插入下标 ${l}。金色是新记录，原数组仍保持有序。`:note||`m = ${m}，中点值为 ${stars[m]}。该更新哪一端？`]
  }
})
const edge=studio({
  section:base+'binary_search_edge',anchor:'blk-3b4f979c0382b7a1',id:'limits',label:'10.3　·　重复观测',art:'ridge',
  title:'第一颗还是最后一颗？',lead:'找出一组重复值的首尾。第一个不小于目标的位置是左端候选。第一个大于目标的位置往前一格，是右端候选。',
  tip:'分别验证候选下标是否越界、对应值是否等于目标。换成不存在的值，观察为什么要验证。',
  task:'验证两端',actions:[['left','左边界'],['right','右边界'],['swap','换值']],
  update(root,key){
    let mode=Number(root.dataset.value||0)
    if(key==='swap')mode=(mode+1)%3
    root.dataset.value=String(mode)
    const v=[5,6,10][mode],right=key==='right',selected=right||key==='left'
    const k=stars.findIndex(x=>right?x>v:x>=v)
    const p=(k<0?stars.length:k)-(right?1:0)
    const ok=stars[p]===v
    return [strip(stars,0,stars.length,selected?p:-1)+`目标 ${v}　·　${selected?'候选下标 '+p:'选择一端'}`,
      !selected?'选左边界或右边界，观察高亮位置。':ok?`${right?'右':'左'}边界为 ${p}，该处恰好等于 ${v}。`:(p>=stars.length?'候选下标越界。':'候选值为 '+stars[p]+'，与目标不同。')+'没有找到，返回 −1。']
  }
})
const two=studio({
  section:base+'replace_linear_by_hashing',anchor:'blk-6c07b72625dd673f',id:'twostars',label:'10.4　·　配对星表',art:'journal',
  title:'两次温差之和',lead:'找两个不同下标，使相对基准的温差之和等于 9 ℃。每读一条记录，先看需要的另一个值是否已在表里。没找到，再记下当前温差和下标。',
  tip:'换一组数据，观察负数如何配对。先查再记，可以避免当前记录与自己配对。',
  task:'先查，再记',actions:[['next','读一条'],['prev','上一步'],['swap','换数据']],
  update(root,key){
    let [mode,t]=(root.dataset.value||'0,0').split(',').map(Number)
    if(key==='swap'){mode=1-mode;t=0}
    if(key==='prev')t=Math.max(0,t-1)
    if(key==='next')t++
    const a=mode?[4,2,-2,11]:[2,7,11,15],seen=new Map<number,number>()
    let note='金色标出下一条待读记录。',focus=t
    for(let i=0;i<t;i++){
      const need=9-a[i],j=seen.get(need)
      if(j!==undefined){
        t=i+1;focus=i;note=`${need} + ${a[i]} = 9，返回下标 (${j}, ${i})。`;break
      }
      seen.set(a[i],i)
      note=`需要 ${need}，表里没有。记下 ${a[i]} 和下标 ${i}。`
    }
    root.dataset.value=[mode,t].join(',')
    return [strip(a,0,a.length,focus)+'温差 → 下标<br>'+([...seen].map(([v,j])=>v+' → '+j).join('　')||'空表'),note]
  }
})
const strategy=studio({
  section:base+'searching_algorithm_revisited',anchor:'blk-dd17530fa8bf84ad',id:'choosefind',label:'10.5　·　搜索决策',art:'rover',
  title:'先看数据，再选方法',lead:'巡检机器人面对三类任务。先看数据是否有序、是否已有索引，再看查询次数和可用空间。',
  tip:'有序数组适合二分查找。哈希表通常能快速处理精确查询，但构建索引也要消耗时间和空间。',
  task:'选择搜索方法',actions:[['scan','线性'],['half','二分'],['map','哈希']],
  update(root,key){
    let t=Number(root.dataset.value||0)
    const questions=['无序日志，只查询一次，不允许修改或建表。','有序数组，要找第一个不小于 12 的位置。','已有编号哈希表，需要重复精确查询编号。']
    const reasons=['直接扫描即可，不需要预处理。','按大小关系缩小区间，可以定位插入点。','已有索引，通常能以常数时间精确查询。']
    let note='选择符合约束的方法。'
    if(t<3&&key!=='reset'){
      const ok=key===['scan','half','map'][t]
      note=(ok?'正确。':'再想想。')+reasons[t]
      if(ok)t++
    }
    root.dataset.value=String(t)
    return [`<div class="ob-question">${questions[t]||'三项任务均已完成'}</div>完成 ${t} / 3`,note]
  }
})
export const lookupLessons=[insert,edge,two,strategy]
