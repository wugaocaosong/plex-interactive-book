import {studio} from './field-studio'
import {sequence} from './field-sequence'
import type {Lesson} from './field-lessons'
const routes=[
  ['初次接触','1.1　算法无处不在','chapter_introduction/algorithms_are_everywhere#daily-letters','用查字典练习排除一半候选，再读第 2 章。'],
  ['复习基础','7.2　二叉树遍历','chapter_tree/binary_tree_traversal#orbit-right','试完四种遍历，再去第 9 章比较图的两种搜索。'],
  ['动手实践','12.4　汉诺塔','chapter_divide_and_conquer/hanota_problem#tower-right','试着用七步搬完三环，再对照递归代码。']
]
const guide=studio({
  section:'chapter_preface/about_the_book',anchor:'blk-98da14c9e53d2970',id:'startmap',label:'0.1　·　出发准备',art:'journal',
  title:'今天从哪里开始？',lead:'把一次阅读变成一个能完成的小任务。选一条路线，先猜结果，再动手验证，最后试着解释每一步。',
  tip:'路线只提供阅读建议。你可以从目录自由切换章节，按自己的节奏学习。',
  task:'选择起点',actions:[['first','新手'],['review','复习'],['practice','实践']],
  update(root,key){
    const i=['first','review','practice'].indexOf(key)
    if(i<0)return ['初次接触　·　复习基础　·　动手实践','选择目标，查看建议章节。']
    const [label,title,url,note]=routes[i]
    return [`${label}<a class="guide-link" href="/read/${url}">${title} →</a>`,note]
  }
})
function checkpoint(section:string,anchor:string,id:string,label:string,title:string,lead:string,tip:string,questions:string[][]){
  return sequence({section,anchor,id,label,title,lead,tip,art:'repair-art',task:'试着判断',actions:[['yes','对'],['no','不对']],
    frames:[...questions.map(([message,answer,hint],i)=>({view:`<div class="ob-question">${message}</div>第 ${i+1} / ${questions.length} 题`,answer,hint,ask:'这句话说得对吗？'})),{view:'全部答对',ask:tip,answer:'',hint:''}]})
}
const read=checkpoint('chapter_preface/suggestions','blk-550ecdb93c35b012','readkeys','0.2　·　阅读约定','先认两个路标','星号标记选读内容。术语的中英文名称有助于查阅资料。看到动画时，先判断下一步，再播放验证。','遇到不懂的步骤，可以回看上一帧，找出发生变化的位置。',[
  ['带星号的章节必须先学完才能继续。','no','星号表示选读，可以先跳过。'],
  ['看动画时，可以先预测下一步，再对照结果。','yes','预测能帮你检查自己是否理解了前一步。']
])
const setup=checkpoint('chapter_appendix/installation','blk-5dca1b1606292672','envcheck','16.1　·　环境自检','写完代码，谁来运行？','以在本机运行 Python 脚本为例。编辑器用来编写代码，解释器负责执行。书内代码实验和本机环境可以分别运行。','在终端查看解释器版本，再运行一条打印语句，核对输出。',[
  ['只要能打开 .py 文件，就说明 Python 解释器已经配置好。','no','能编辑文件并不能证明解释器可以运行。'],
  ['本机运行 print(2 + 3) 时，期望看到 5。','yes','先算括号中的表达式，再打印结果。']
])
const review=checkpoint('chapter_appendix/contribution','blk-065ec55aeb4e653d','errata','16.2　·　勘误记录','怎样让别人复现问题？','发现算法演示有误时，先记录章节、输入、操作步骤和实际输出，再说明期望结果及理由。','一条清晰的勘误包含位置、复现步骤、实际结果和预期结果。',[
  ['只写“这个排序错了”就能让其他人复现。','no','还需要具体章节、输入和操作。'],
  ['示例报告：冒泡排序输入 [2,1]，交换后仍为 [2,1]，预期 [1,2]。','yes','这条示例给出了输入、操作与输出差异。']
])
const cards=studio({
  section:'chapter_appendix/terminology',anchor:'blk-a0ad2584b01b53d4',id:'flashterms',label:'16.3　·　随身术语卡',art:'journal',
  title:'翻一张术语卡',lead:'先看英文，试着说出中文含义，再翻面核对。卡片按照后面术语表的顺序排列。也可以反过来从中文回忆英文。',
  tip:'记住名称之后，再用自己的话解释它解决的问题。遇到不熟悉的术语，回到相关章节做一道练习。',
  task:'中英对照',actions:[['prev','上一张'],['flip','翻面'],['next','下一张']],
  update(root,key){
    const rows=JSON.parse(root.dataset.rows||'[]') as string[][]
    if(!rows.length)return ['术语卡','请查阅后面的术语表。']
    let [i,side]=(root.dataset.value||'0,0').split(',').map(Number)
    if(key==='flip')side=1-side
    if(key==='next'||key==='prev')i=(i+rows.length+(key==='next'?1:-1))%rows.length
    root.dataset.value=[i,side].join(',')
    const safe=document.createElement('span')
    safe.textContent=rows[i][side]
    return [`<div class="ob-question">${safe.innerHTML}</div>第 ${i+1} / ${rows.length} 张`,side?'回想英文名称，翻面核对。':'试着说出中文名称，翻面核对。']
  }
})
const glossary:Lesson={...cards,prepare(body){
  const rows=Array.from(body.querySelectorAll('table tbody tr'),row=>Array.from(row.querySelectorAll('td'),cell=>cell.textContent?.trim()||'')).filter(r=>r.length===2)
  if(!rows.length)return
  cards.prepare(body)
  const lab=body.querySelector<HTMLElement>('.flashterms-right .fs-lab')
  if(!lab)return
  lab.dataset.rows=JSON.stringify(rows)
  cards.click(lab.querySelector<HTMLButtonElement>('[data-field-key=reset]')!,body)
}}
export const guidebookLessons=[guide,read,setup,review,glossary]
