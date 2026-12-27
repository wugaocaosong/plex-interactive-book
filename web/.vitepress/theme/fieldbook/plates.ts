import atlas from '../reader-atlas.json'
import {fromSection,missions} from '../voyage/catalog'
import {mini} from './examples'
import {extra} from './examples2'
import {depth} from './hub'
import './plates.css'
export const typeNames=['航行故事','机械图解','分步推演','方案对照','自由发现','手写推理']
const samples={...mini,...extra}
const fallback=['rules','what_is_dsa','time_complexity','number_encoding','linked_list','deque','hash_collision','avl_tree','top_k','graph_traversal','binary_search_edge','selection_sort','hanota_problem','n_queens_problem','knapsack_problem','greedy_algorithm','terminology']
samples.josephus='1 号报 1|2 号报 2|3 号离开|沿编号递增，下一轮谁报 1？|1 号|4 号|1|从离开者的下一位继续计数。|最后一位离开时怎样绕回队首？'
samples['josephus-code']='队列 1、2、3、4|前两人移到队尾|弹出队首|下一次操作前队列是什么顺序？|4、1、2|1、2、4|0|前两位依次转到队尾，弹出 3 后，4 已在最前。|报数从 3 改到 4，循环次数怎么变？'
samples.hello='阅读题意|提出预测|画图复查|想知道自己能否独立推理，先做什么？|合上答案预测|照抄推演|0|先留下自己的推演，再逐步核对。|挑出一处曾看错的条件。'
samples.reference='查看图注|查原始出处|对照版本|复现实验时，除了来源还应该保留什么？|页面配色|材料版本和输入|1|输入、实现和版本都会影响复现。|写一条别人可以照做的实验说明。'
samples.rules='已选 1 号门|主持人知道奖品位置|他打开另一扇空门|始终换门，哪种初选会赢？|选到了羊|选到了车|0|主持人一定避开奖品并打开一扇未选的空门。初选羊，换门就能赢。|把门增加到 10 扇并只留一扇未选门。'
export const tiles=[0,0,0,1,1,2,3,4,4,5,3,6,6,7,8,8,8]
export function plate(id:number){
 const t=tiles[id]||0
 return {'--plate-pos':(t%3)*50+'% '+Math.floor(t/3)*50+'%'}
}
export function specimen(section:string,id:number){
 const token=section.split('/').pop()||''
 const chapters=atlas[id]?.sections||[]
 const prefix=chapters.findIndex(x=>x.id===section)
 const variant=token==='index'?0:token==='summary'?3:token==='exercises'?5:token==='linked_list'?1:(id+Math.max(0,prefix))%6
 const standalone=section==='chapter_reference/index'?'reference':section==='chapter_hello_algo/index'?'hello':token
 const index=token==='summary'?chapters.length-1:token==='exercises'?Math.floor(chapters.length/2):token==='index'?0:-1
 const part=chapters[index]?.id.split('/').pop()||''
 const sample=samples[standalone]||samples[part]||samples[fallback[id]]||samples.rules
 const [a,b,c,q,x,y,key,why,challenge]=sample.split('|')
 return {steps:[a,b,c],q,choices:[x,y],key:Number(key),why,challenge,variant,title:chapters[prefix]?.title||({hello:"序",reference:"参考文献",summary:"章节小结",exercises:"章节练习"} as Record<string,string>)[standalone]||missions[id].label,token}
}
export function decoratePlate(root:HTMLElement,section:string,title:string){
 const id=fromSection(section)
 if(id==null||!section.startsWith('chapter_')||root.querySelector('.ink-leaf'))return
 const body=root.matches('.study-article')?root.querySelector(':scope > .study-body') as HTMLElement:root
 if(!body?.querySelector('h1'))return
 const s=specimen(section,id)
 const el=document.createElement('div')
 el.className='ink-leaf ink-'+s.variant
 el.dataset.block='fieldbook-'+s.token
 el.dataset.textIgnore=''
 el.style.setProperty('--plate-pos',plate(id)['--plate-pos'])
 const b=document.createElement('button')
 b.type='button';b.dataset.miniature=section
 b.innerHTML='<i aria-hidden="true"></i><span><strong></strong><em></em></span>'
 b.querySelector('strong')!.textContent=s.token==='linked_list'?'怎样让 D 接在 A 后面？':s.token==='installation'?'输出与预期不符，先查哪一步？':s.q
 b.querySelector('em')!.textContent=s.token==='linked_list'?'拆接空间站　↗':depth.value===2?'写出推理　↗':['续写故事','拆开图解','逐步推演','比较方案','动手验证','手写推理'][s.variant]+'　↗'
 b.setAttribute('aria-label',title+' · '+s.q)
 el.append(b)
 if(s.token==='linked_list'){
  // Rebuilt with each leaf, so the controls work in study and paged layouts.
  el.dataset.chain='initial'
  const map=document.createElement('section')
  map.className='ink-chain'
  map.innerHTML='<div role="status" aria-live="polite"><b>A</b><i>→</i><b class="link-d">D</b><i class="link-d">→</i><b>B</b><i>→</i><b>C</b></div><div><button type="button" data-rewire="inserted">插入 D</button><button type="button" data-rewire="broken">断开 A</button><button type="button" data-rewire="initial">复原</button></div>'
  el.append(map)
 }else{
  const panel=document.createElement('div')
  panel.className='ink-prediction'
  for(const [index,text] of s.choices.entries()){
   const option=document.createElement('button')
   option.type='button'
   option.dataset.predict=String(index)
   option.dataset.section=section
   option.textContent=text
   panel.append(option)
  }
  const result=document.createElement('output')
  result.setAttribute('aria-live','polite')
  panel.append(result)
  el.append(panel)
 }
 // Insert between source blocks. Existing anchors and text stay byte-for-byte intact.
 const parts=Array.from(body.children)
 const pos=parts.find((p,i)=>i>2&&p.tagName==='H2')||parts.find((p,i)=>i>3&&p.tagName==='P')
 if(section==='chapter_appendix/installation'){
  const firstHeading=body.querySelector(':scope > h2')
  if(firstHeading)firstHeading.before(el)
  else body.querySelector('h1')!.after(el)
 }else if(pos)pos.before(el)
 else body.append(el)
}
