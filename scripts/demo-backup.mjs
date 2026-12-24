import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
const root=resolve(import.meta.dirname,'..')
const read=name=>JSON.parse(readFileSync(resolve(root,name),'utf8'))
const atlas=read('web/.vitepress/theme/reader-atlas.json')
const core=atlas.slice(1,16).flatMap(c=>c.sections)
const records=[],bookmarks=[],visits={}
const time=i=>new Date(Date.now()-(i+1)*3600000).toISOString()
const add=(id,value,i=0)=>records.push({id,value,updatedAt:time(i)})
const text=[
 ['10.1','每次先判断中点。目标比中点大时，左边界要跨过中点，否则只剩两个数时可能一直循环。','1 3 5 7 9 11 13','找 11：中点 7 小于目标，保留右侧三格。','下一轮比较 11，命中下标 5。',5],
 ['7.2','我把遍历想象成拍照，第一次到就拍是前序，从左边回来再拍是中序。','4 2 1 3 6 5 7','先访问根 4，再依次访问左右子树。','换成中序后得到 1、2、3、4、5、6、7。',0],
 ['14.4','容量从大到小更新，这样不会在同一轮重复选中当前物品。','0 1 2 3 4 5 6','容量 6，物品重量 2，价值 5，每件只能选一次。','先更新容量 6，再退回到 2。',6],
 ['8.3','保留最大的三项时，堆顶是三者中最小的一个，正好能作为新数字的门槛。','4 9 2 7','读到 7 时，当前门槛是 2。','用 7 换出 2，新的门槛变成 4。',2],
 ['6.2','同一个桶里可能有多个键，命中桶之后还要比较原键。','2 7 12 17','散列规则 h(x) = x mod 5。','余数都是 2，用链表串起来。',2],
 ['9.3','广搜按距离分层，入队时就标记，避免同一个顶点反复排队。','A B D C E','航线 AB、AD、BC、BE，按字母顺序扫描邻居。','第 0 层 A，第一层 B、D，第二层 C、E。',0],
 ['4.1','在中间插入前，先从最右端向后腾位置，避免把原来的数覆盖掉。'],
 ['4.2','删除节点只需要改变前驱的指向，真正花时间的是找到前驱。'],
 ['5.1','括号匹配时，先检查栈是否为空，再判断栈顶和右括号是否配对。'],
 ['5.2','排队取餐可以用队列模拟。想一想环形队列如何区分队空和队满。'],
 ['11.5','基准选择会影响递归深度。下次试一下已经有序的输入。'],
 ['13.4','两个皇后行差和列差的绝对值相等时，说明它们在同一条斜线上。'],
 ['1.2','算法是一组明确步骤，同样的解法可以用不同语言编写。'],
 ['2.3','规模翻倍，平方级算法的操作量大约变成四倍。'],
 ['3.4','字符数和字节数不同。UTF-8 里的中文和英文字母占用的字节数可能不同。'],
 ['7.4','中序遍历二叉搜索树，可以按从小到大的顺序得到各键。'],
 ['12.4','把最大的盘子单独看成中间一步，两边就都是规模小一层的子问题。'],
 ['15.1','面额 1、3、4 凑 6 元，先拿 4 会多花一枚硬币。贪心选择需要证明。']
]
const seen=new Set()
for(const [i,[number,note,series,question,result,focus]] of text.entries()){
 const {id,title,block}=core.find(s=>s.title.startsWith(number+' '))
 seen.add(id)
 const page=read('web/public/book/pages/'+id+'.json')
 const blockId=page.html.match(/<h1[^>]*data-block="([^"]+)"/)[1]
 const loc={sectionId:id,blockId,offset:0},createdAt=time(i)
 if(i<12)bookmarks.push({...loc,blockId:block,id:'sample-'+i,title,note,excerpt:note,createdAt,tag:['mastered','doubt','extend'][i%3]})
 add('annotation:pilot-'+i,{id:'pilot-'+i,sectionId:id,kind:'note',start:loc,end:loc,exact:title,prefix:'',suffix:'',note,status:'located',blockNote:true,createdAt,updatedAt:createdAt},i)
 if(!series)continue
 const marks=[]
 function mark(kind,color,props){marks.push({kind,id:'m'+marks.length,color,...props})}
 const label=(x,y,text,fontSize=26,color='#e5f5ff')=>mark('text',color,{x,y,text,fontSize})
 label(65,86,title,42);label(65,161,question)
 const cells=series.split(' '),gap=850/cells.length
 cells.forEach((v,j)=>{
  const x=74+gap*j,c=j===focus?'#ffcf62':'#78d8ff'
  mark('shape',c,{shape:'rectangle',seed:j+3,x,y:213,width:gap-14,height:85,strokeWidth:3})
  label(x+gap/2-19,267,v,34,c)
 })
 const x=74+gap*(focus+.5)
 mark('shape','#ffcf62',{x,y:367,width:-8,height:-59,shape:'arrow',seed:47,strokeWidth:4})
 label(70,425,result,28,'#90f1d2')
 mark('stroke','#90f1d2',{points:[[68,446],[180,443],[352,447],[577,444],[608,447]],strokeWidth:3})
 label(70,522,'复盘   /   '+note.split('，')[0],21,'#a3bce3')
 add('blackboard:'+id,{version:3,sectionId:id,activeId:'board',updatedAt:createdAt,boards:[{id:'board',name:title,marks,width:1000,height:600,background:'#081426'}]},i)
}
for(const s of core)if(seen.size<44)seen.add(s.id)
Array.from(seen).forEach((id,i)=>visits[id]={opened:time(i),...i<32?{active:time(i)}:{}})
add('reader:journey:1',visits);add('bookmarks',bookmarks)
for(const [i,c] of read('web/.vitepress/theme/chapter-learning.json').slice(0,6).entries()){
 add('chapter-quiz:v2:'+c.id,{version:2,responses:c.questions.map((q,j)=>({id:q.id,value:i%2&&j===0&&q.type==='single'?(q.answer+1)%q.options.length:q.answer,submitted:true}))},i+2)
}
for(const ex of read('web/public/learning/exercises.json').slice(0,4)){
 add('attempt:'+ex.id,{exerciseId:ex.id,hints:1,updatedAt:time(4),results:ex.tests.map(t=>({input:t.args,actual:t.expected,expected:t.expected,passed:true}))})
}
for(const [i,entry] of ['模拟一万次，换门比不换门更容易成功。','最后留下 4 号。','已连接 B 和 C，下一步补全对称矩阵。'].entries())
 add('archive:v1:'+i,{step:i===2?1:4,achieved:i===2?1:4,entries:[entry],updates:Date.parse(time(i+1))})
mkdirSync(resolve(root,'output'),{recursive:true})
writeFileSync(resolve(root,'output/GeniusPilot-backup.json'),JSON.stringify({format:'plex-learning',book:'plex-interactive-book',version:3,exportedAt:new Date().toISOString(),records},null,2))
