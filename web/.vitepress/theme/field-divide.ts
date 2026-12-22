import {sequence,type Frame} from './field-sequence'
import {studio} from './field-studio'
import {treeDiagram} from './field-nodes'
const base='chapter_divide_and_conquer/'
function strips(groups:string[]){
  return `<div class="dc-strips">${groups.map(g=>`<b>${g}</b>`).join('')}</div>`
}
const divide=sequence({
  section:base+'divide_and_conquer',anchor:'blk-81807a723fd7ba6a',id:'modules',label:'12.1　·　能源模块',art:'belt-art',
  title:'先拆分，再合并',lead:'四块能源模块按 4、1、3、2 到站。这里按层展示归并排序。每次把本层各组对半分，直到每组只剩一块。',
  tip:'一个元素天然有序。再逐层合并相邻的有序组。比较两边的首项，先取小的，不能直接拼接。',
  task:'调度分治任务',actions:[['split','拆分'],['merge','归并']],
  frames:[['4 1 3 2'],['4 1','3 2'],['4','1','3','2'],['1 4','2 3'],['1 2 3 4']].map((groups,i)=>({
    view:'第 '+i+' 步'+strips(groups)+'当前有 '+groups.length+' 组',
    answer:i<2?'split':i<4?'merge':'',
    ask:i===4?'合并完成。两组有序模块已合成 1、2、3、4。':i<2?'还有未排序的组。下一步应该做什么？':'各组内部已排好，下一步怎么做？',
    hint:i<2?'归并需要两个有序组。先继续拆分。':'各组已有序，可以两两归并。'
  }))
})
function searchFrames():Frame[]{
  const a=[2,5,8,12,16,23,38],frames:Frame[]=[]
  function find(l:number,r:number){
    const m=Math.floor((l+r)/2),v=a[m]
    const view=`<div class="ob-strip">${a.map((x,i)=>`<span class="${i===m?'selected':i<l||i>r?'out':''}">${x}<small>${i}</small></span>`).join('')}</div>闭区间 [${l}, ${r}]　·　目标 16`
    frames.push({view,ask:'中点值是 '+v+'，下一步选择哪一项？',answer:v===16?'hit':v>16?'left':'right',hint:v===16?'已经命中，返回下标。':'比较 16 和 '+v+'，排除包含中点的那一半。'})
    if(v!==16){
      if(v>16)find(l,m-1)
      else find(m+1,r)
    }else frames.push({view,ask:'命中下标 4。把 4 原样返回给上一层，直到最初的调用。',answer:'',hint:''})
  }
  find(0,a.length-1)
  return frames
}
const recur=sequence({
  section:base+'binary_search_recur',anchor:'blk-b1c4ec075a03fa4e',id:'recursearch',label:'12.2　·　递归搜索',
  title:'只递归一边',lead:'信号编号已经升序排列。搜索 16 时，若中点不是目标，只需递归搜索仍有可能的一半。这里左右两端都包含在区间内。',
  tip:'命中时返回下标。若左端超过右端，则返回 −1。与归并排序相比，想一想这里为什么不需要合并两个结果。',
  task:'选择下一层',actions:[['left','左半'],['hit','命中'],['right','右半']],frames:searchFrames()
})
function rebuildFrames():Frame[]{
  const frames:Frame[]=[],tree:(number|string|null)[]=Array(7).fill(null)
  function build(pre:number[],mid:number[],i:number){
    if(!pre.length)return
    const root=pre[0],j=mid.indexOf(root)
    tree[i]='?'
    const options=[1,2,3,4,5].map(v=>`<button type="button" data-field-key="root${v}">${v}</button>`).join('')
    frames.push({view:treeDiagram(tree,[i])+`<div class="fi-actions">${options}</div>`,ask:`前序 ${pre.join(' ')}　中序 ${mid.join(' ')}。选出这棵子树的根。`,answer:'root'+root,hint:'当前前序序列的第一项就是根。根据它在中序的位置分出左右子树。'})
    tree[i]=root
    build(pre.slice(1,j+1),mid.slice(0,j),2*i+1)
    build(pre.slice(j+1),mid.slice(j+1),2*i+2)
  }
  build([1,2,4,5,3],[4,2,5,1,3],0)
  frames.push({view:treeDiagram(tree,[0]),ask:'重建完成。按中序巡检可读出 4、2、5、1、3。',answer:'',hint:''})
  return frames
}
const rebuild=sequence({
  section:base+'build_binary_tree_problem',anchor:'blk-859be1365f051385',id:'rebuild',label:'12.3　·　重建航线',art:'ring-art',
  title:'用两份记录还原树',lead:'前序记录为 1、2、4、5、3。中序记录为 4、2、5、1、3。站点编号互不重复。先确定根，再构建左子树和右子树。',
  tip:'前序首项给出根。在中序里，根左边有几项，前序里根之后就有几项属于左子树。',
  task:'填入金色节点',frames:rebuildFrames()
})
const tower=studio({
  section:base+'hanota_problem',anchor:'blk-3b2d20769b1aac2b',id:'tower',label:'12.4　·　汉诺塔',art:'ridge',
  title:'三座能源塔',lead:'把能源环从 A 柱搬到 C 柱，B 柱可以临时停放。每次只能拿最上面的一环。大环不能压在小环上。',
  tip:'先把上面的环搬到 B，再把最大环搬到 C，最后把 B 上的环搬到 C。三环最少要走 7 步。换成四环试试看。',
  task:'把环移到 C 柱',actions:[['mode','换环数'],['back','撤回']],
  update(root,key){
    let [n,history,selected]=JSON.parse(root.dataset.value||'[3,[], -1]') as [number,number[][],number]
    if(key==='mode'){n=7-n;history=[];selected=-1}
    if(key==='back'){if(selected<0)history.pop();selected=-1}
    const piles=[Array.from({length:n},(_,i)=>n-i),[],[]] as number[][]
    function transfer(from:number,to:number){piles[to].push(piles[from].pop()!)}
    for(const [s,d] of history)transfer(s,d)
    let note='先点起点，再点终点。再次点起点可取消。'
    if(key.startsWith('rod')&&piles[2].length<n){
      const i=Number(key.slice(3)),dest=piles[i]
      if(selected===i)selected=-1
      else if(selected<0){
        if(!dest.length)note='这根柱子是空的，请另选一根。'
        else{selected=i;note='已选 '+dest[dest.length-1]+' 号环。请选择目标柱。'}
      }else{
        const src=piles[selected]
        if(dest.length&&src[src.length-1]>dest[dest.length-1])note='大环不能压在小环上。请选择其他目标柱。'
        else{transfer(selected,i);history.push([selected,i]);selected=-1;note='移动成功。继续搬运下一环。'}
      }
    }
    root.dataset.value=JSON.stringify([n,history,selected])
    const rods=piles.map((pile,i)=>`<button type="button" data-field-key="rod${i}" aria-label="${'ABC'[i]} 柱，从底向上 ${pile.join('、')||'空'}" aria-pressed="${selected===i}"><span>${'ABC'[i]}</span>${pile.map(r=>`<b data-ring="${r}" style="width:${27+17*r}%">${r}</b>`).join('')}</button>`).join('')
    const min=2**n-1
    return [`<div class="dc-towers">${rods}</div>${n} 环　·　已走 ${history.length} 步`,piles[2].length===n?'搬运完成！'+(history.length===min?'达成最少 '+min+' 步。':'最少需要 '+min+' 步，试试更短的路线。'):note]
  }
})
export const divideLessons=[divide,recur,rebuild,tower]
