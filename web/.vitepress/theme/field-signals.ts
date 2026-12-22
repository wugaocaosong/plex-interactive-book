import {studio} from './field-studio'
import {treeDiagram} from './field-nodes'

const base='chapter_heap/'
function swap(a:number[],i:number,j:number){
  ;[a[i],a[j]]=[a[j],a[i]]
}
function array(a:number[],i:number){
  return `<div class="branch-array">${a.map((v,j)=>`<span class="${i===j?'lit':''}">${v}<small>${j}</small></span>`).join('')}</div>`
}
const rise=studio({
  section:base+'heap',anchor:'blk-c109ff4b51fd686e',id:'uplink',label:'8.1　·　优先调度',art:'relay-art',
  title:'谁先升到堆顶？',lead:'大顶堆中，父节点不小于任何一个孩子。把新任务追加到末尾，点选它的父节点完成交换。选错不会改变原来的堆。',
  tip:'金色是新任务。若它已到达根，或不大于父节点，点停止。换一个优先级较低的任务，观察停止位置。',
  task:'让新任务上浮',actions:[['stop','停止'],['swap','换任务']],
  update(root,key){
    let [n,i,done]=(root.dataset.value||'10,5,0').split(',').map(Number)
    if(key==='swap'){n=n===10?6:10;i=5;done=0}
    const a=[9,7,8,3,5,n]
    for(let j=5;j>i;j=Math.floor((j-1)/2))swap(a,j,Math.floor((j-1)/2))
    const prev=a.slice(),p=Math.floor((i-1)/2),can=i>0&&a[i]>a[p]
    let note='找到金色节点的父节点，判断要不要交换。'
    if(!done&&key==='stop'){
      if(can)note=`${n} 大于父节点 ${a[p]}，还不能停止。`
      else done=1
    }else if(!done&&key.startsWith('at')){
      if(!can)note='上浮条件已不满足，点停止结束。'
      else if(Number(key.slice(2))!==p)note='只能与直接相连的父节点交换。'
      else{swap(a,i,p);i=p;note=i?'交换成功。继续比较新位置的父节点。':'已经到达堆顶，点停止确认。'}
    }
    root.dataset.value=[n,i,done].join(',')
    return [treeDiagram(a,[i],true,prev)+array(a,i),done?`堆序恢复。任务 ${n} 停在下标 ${i}，堆顶是 ${a[0]}。`:note]
  }
})
const build=studio({
  section:base+'build_heap',anchor:'blk-fe855fdebc48b068',id:'sift',label:'8.2　·　重排信号',art:'ring-art',
  title:'从最后一个父节点开始',lead:'七个任务排成一棵完全二叉树。从下标 2 开始，依次整理 2、1、0 号子树。金色节点比孩子小时，与较大的孩子交换。',
  tip:'交换之后继续向下检查。同一棵子树满足堆序后，点完成本轮，再处理下一棵子树。',
  task:'自底向上建堆',actions:[['finish','完成本轮'],['back','撤回']],
  update(root,key){
    let history=root.dataset.value||''
    if(key==='back')history=history.slice(0,-1)
    const a=[2,4,3,9,5,8,7]
    let start=2,i=2
    function move(op:string){
      if(op==='f'){i=--start;return}
      swap(a,i,Number(op));i=Number(op)
    }
    for(const op of history)move(op)
    const prev=a.slice()
    let note='点选应与金色节点交换的孩子。'
    if(start>=0){
      const left=i*2+1,right=left+1,larger=a[right]>a[left]?right:left
      const needs=left<a.length&&a[larger]>a[i]
      const op=key==='finish'?'f':key.startsWith('at')?key.slice(2):''
      if(op){
        if(op===(needs?String(larger):'f')){
          history+=op;move(op)
          note=op==='f'?'下一轮从下标 '+start+' 开始。':'继续向下检查。若无需交换，完成本轮。'
        }else note=needs?'还要下沉。比较两个孩子，选择较大的一个。':'此处已经满足堆序，点完成本轮。'
      }
    }
    root.dataset.value=history
    return [treeDiagram(a,[i],true,prev)+array(a,i),start<0?'建堆完成。堆顶是 9，其余元素只需满足父子间的大小关系。':note]
  }
})
const top=studio({
  section:base+'top_k',anchor:'blk-0af810ad34623e66',id:'spectrum',label:'8.3　·　深空信号',
  title:'只留最强的三个信号',lead:'已经收到 5、9、8。把它们放进小顶堆，最弱的 5 就在堆顶。下一条信号更强时，替换堆顶并向下调整。',
  tip:'金色竖条是当前信号。若它不强于堆顶就跳过。接收完所有信号，堆顶就是第三强的信号。',
  task:'保留还是跳过？',actions:[['keep','保留'],['skip','跳过'],['back','撤回']],
  update(root,key){
    const stream=[7,12,4,10,6,11,9],a=[5,9,8]
    let t=Number(root.dataset.value||0)
    if(key==='back')t=Math.max(0,t-1)
    function take(v:number){
      a[0]=v
      const j=a[1]<a[2]?1:2
      if(a[0]>a[j])swap(a,0,j)
    }
    for(const v of stream.slice(0,t))if(v>a[0])take(v)
    const prev=a.slice(),v=stream[t],min=a[0]
    let note=`收到 ${v}，与堆顶 ${min} 比较。`
    if(t<stream.length&&(key==='keep'||key==='skip')){
      if((v>min)===(key==='keep')){
        if(v>min)take(v)
        t++
        note=`${v>min?'已替换 '+min:'已跳过 '+v}。下一条是 ${stream[t]}，当前门槛为 ${a[0]}。`
      }else note=`${v} ${v>min?'>':'≤'} ${min}，应${v>min?'保留':'跳过'}。再试一次。`
    }
    root.dataset.value=String(t)
    const bars=stream.map((n,j)=>`<b style="--level:${n/12*100}%" class="${j===t?'now':j<t?'past':''}">${n}</b>`).join('')
    return [`<div class="signal-bars">${bars}</div>`+treeDiagram(a,[0],false,prev),t===stream.length?`最强三条是 ${[...a].sort((x,y)=>y-x).join('、')}。第三强为 ${a[0]}。`:note]
  }
})
export const signalsLessons=[rise,build,top]
