import {sound} from './reader-sound'
import atlas from './reader-atlas.json'
import {recordVisit} from './reader-journey'
import {bookEvent} from './book-activity'
import {ref} from 'vue'

const rows=`1.1|面额 5、2、1，凑 8 元最少要几枚？|3|先试两枚能否拼成 8|5＋2＋1，任意两枚都凑不齐
1.2|从 3 出发，每步翻倍，到 24 要几步？|3|画出每步的输出|3 → 6 → 12 → 24
2.1|甲运行 3、7、5 毫秒，平均耗时多少？|5|总时间除以运行次数|15 ÷ 3
2.2|递归 f(4) 每次减一，到 f(0) 停，共调用几次？|5|包含第一次和终止层|参数依次是 4、3、2、1、0
2.3|输入规模翻倍，操作量恰为 n²，变为几倍？|4|把 n 换成 2n|(2n)² = 4n²
2.4|新建 3 行 5 列的辅助矩阵，有几个元素？|15|逐行累加|3 × 5
3.1|一条含 6 个节点的单链，节点间有几条边？|5|尾节点没有后继|前五个各连一条边
3.2|一个 32 位整数占几个 8 位字节？|4|每八位分成一组|32 ÷ 8
3.3|二进制 1011 对应的无符号十进制数？|11|从右向左位权翻倍|8＋0＋2＋1
3.4|UTF-8 编码的 A中 共几字节？|4|两种字符长度不同|A 占 1 字节，中占 3 字节
4.1|数组首地址 100，每项 4 字节，下标 3 的地址？|112|下标从零算起|100＋3 × 4
4.2|A → B → C → D，删掉 B 后从 A 到 D 走几条边？|2|让 A 直接指向 C|A → C → D
4.3|满容量 4 的列表，每次扩容翻倍，存下 9 项容量为多少？|16|扩一次够吗|4 → 8 → 16
4.4|从缓存行首顺序读 9 个整数，每行装 4 个，涉及几行？|3|不足一行仍要读取|分成 4、4、1
5.1|依次压入 2、7、4，弹两次，第二次拿到几？|7|后进先出|先取 4，再取 7
5.2|依次入队 2、7、4，第一次出队几？|2|看最先到达的元素|队首是 2
5.3|队列 [3,5] 左入 8、右出一次，还剩几个？|2|左右端分开操作|剩下 [8,3]
6.1|同一个键先写 4，再写 9，读到几？|9|检查键是否改变|同键覆盖旧值
6.2|取模 5 分桶，2、7、12 插完后 2 号桶有几个键？|3|逐个算余数|三个键除以 5 都余 2
6.3|散列规则为各位数字和模 7，键 358 落在哪个桶？|2|先求各位之和|16 除以 7 余 2
7.1|满二叉树有三层，最底层几个节点？|4|根为第一层|各层为 1、2、4
7.2|根 5，左 2，右 8，中序遍历第二个值？|5|左、根、右|顺序为 2、5、8
7.3|完全二叉树从 0 编号，下标 3 的右孩子下标？|8|左孩子为 2i＋1|右孩子为 2 × 3＋2
7.4|依次插入 6、3、8、4 到空搜索树，4 的父节点？|3|先与根比较|先向左到 3，再向右
7.5|空 AVL 树依次插入 3、2、1，平衡后的根？|2|出现左左失衡|右旋后中间值升为根
8.1|大顶堆放入 4、8、2、7，堆顶是几？|8|根不小于任意后代|最大值在根
8.2|从 0 编号的 10 项完全二叉树，最后一个非叶下标？|4|找下标 9 的父节点|向下取整 (9－1) ÷ 2
8.3|小顶堆保留最大的三项，依次读入 4、9、2、7，堆顶？|4|先淘汰最小项|留下 4、7、9，堆顶最小
9.1|4 个顶点的无向简单完全图有几条边？|6|每一对只算一次|4 × 3 ÷ 2
9.2|无向简单图新增一条边，邻接矩阵有几格从 0 变 1？|2|矩阵关于对角线对称|两个方向各一格
9.3|只有 AB、AC、BD 三条无向边，从 A 广搜到 D 距离几条边？|2|按层扩展|A → B → D
10.1|下标 0 到 8，中点值 12，目标 17，升序二分的新左端？|5|中点也可以排除|中点 4，左端移到 4＋1
10.2|在 [1,3,3,7] 的首个 3 前插入，下标从 0 算是多少？|1|相等时继续找左边界|只有 1 比目标小
10.3|[1,3,3,3,6] 中最后一个 3 的下标？从 0 开始。|3|先找首个大于 3 的位置|下标 4 往前一格
10.4|两数之和为 13，当前值 8，应向哈希表查几？|5|查互补值|13－8
10.5|线性扫描 7 个不同元素，目标不存在，比较几次？|7|何时才能断定不存在|需要检查每一项
11.1|[3,1,2] 中有几对逆序？|2|枚举左大右小的数对|只有 (3,1)、(3,2)
11.2|[5,3,8,2] 升序选择排序首轮后，末项为几？|5|最小值与首项交换|2 与 5 交换
11.3|[4,1,3,2] 从左向右升序冒泡一轮，交换几次？|3|追踪最大值|4 依次跨过 1、3、2
11.4|把 3 插入升序 [1,4,6]，几个旧元素要右移？|2|只移动比 3 大的值|6 和 4 依次右移
11.5|[5,2,8,1,7] 用 5 划分，严格小于基准的有几个？|2|不算基准本身|只有 2 和 1
11.6|合并 [1,5] 和 [2,4]，第三个输出？|4|比较两个剩余队首|1 → 2 → 4 → 5
11.7|升序堆排序第一轮把 9、2、6、4 中的几放到末尾？|9|用大顶堆|堆顶最大，先固定末位
11.8|每十个数一个桶，0 至 9 为第 0 桶，38 进几号桶？|3|看十位|30 至 39 在第 3 桶
11.9|[2,1,2,0,2] 中，值 2 的原始频数？|3|只统计等于 2 的项|第 1、3、5 项
11.10|按个位稳定升序排 [31,12,21]，第二项？|21|个位相同时保留顺序|31 和 21 先后排在 12 前
12.1|8 项每次均分两半，拆到单项要几轮？|3|跟踪一条分支|8 → 4 → 2 → 1
12.2|递归二分闭区间 [2,8]，目标小于中点值，升序新右端？|4|中点不再保留|中点 5 减一
12.3|前序 [4,2,1,6]，中序 [1,2,4,6]，左子树几个节点？|2|前序首项是根|中序中 4 左侧是 1、2
12.4|三根柱子，移动 3 个盘最少几次？|7|先把上面两盘移走|3＋1＋3
13.1|路径 [2,5,7] 撤销最后一步，新末项为几？|5|只撤销刚加入的值|移除 7 后剩 [2,5]
13.2|4 个不同数全排列，固定首位后有几种？|6|还剩三个位置|3 × 2 × 1
13.3|正数子集目标 9，当前和 7，下一项最多可加几？|2|超过目标便剪枝|9－7
13.4|4 列棋盘首行第 2 列放皇后，次行还有几个安全格？|1|排除同列与两条斜线|只剩第 4 列
14.1|每次爬 1 或 2 阶，爬 4 阶有几种走法？|5|按最后一步分类|到 3 阶有 3 种，到 2 阶有 2 种
14.2|普通递归算 F(4)，F(0)、F(1) 终止，F(2) 被调用几次？|2|分别展开 F(3) 和 F(2)|直接一次，经过 F(3) 一次
14.3|最小路径和，上方累计 6，左方 4，当前代价 3，新状态？|7|取较小前驱再加代价|4＋3
14.4|容量 6，只有一件重 2 价值 5 的物品，0-1 背包最大价值？|5|每件限用一次|取完唯一一件后不能重复取
14.5|容量 6，重 2 价值 5 的物品无限供应，最大价值？|15|先算能装多少件|3 × 5
14.6|cat 变为 cut，最少几次单字符编辑？|1|找不同的位置|把 a 替换为 u
15.1|面额 1、3、4，凑 6 每次取可用最大值，取几枚？|3|先取 4|4＋1＋1，比 3＋3 多一枚
15.2|重 4 价值 12 的物品可分割，只能装 3，能取多少价值？|9|先求单位价值|12 ÷ 4 × 3
15.3|两挡板高度 3 和 7，间距 4，能装多少水？|12|水面由短板决定|3 × 4
15.4|把 8 拆成至少两个正整数，最大乘积？|18|比较 4＋4 和 3＋3＋2|3 × 3 × 2 优于 4 × 4`.split('\n').map(line=>line.split('|'))
const sections=atlas.slice(1,16).flatMap(c=>c.sections)
export const forecasts=new Map(sections.map(s=>{
 const row=rows.find(r=>r[0]===s.title.split(' ')[0])!
 return [s.id,{question:row[1],answer:Number(row[2]),hint:row[3],reason:row[4]}]
}))
export const lastPrediction=ref<{id:string,value:number,passed:boolean}>()
export const forecastBlock=(id:string)=>'forecast-'+id.replace('/','-')
export function addForecast(title:HTMLElement,id:string){
 const item=forecasts.get(id)
 if(!item)return
 const box=document.createElement('section')
 box.className='forecast'
 box.dataset.block=forecastBlock(id)
 box.dataset.textIgnore=''
 box.dataset.forecast=id
 box.innerHTML='<strong>先猜一步</strong><div></div><label>预测值 <input type="number" step="1" inputmode="numeric" autocomplete="off"></label> <button type="button">验证</button> <button type="button" data-tip>提示</button><output role="status">输入一个整数，再验证你的想法。</output>'
 box.children[1].textContent=item.question
 // Preserve authored opening spreads, including the original linked-list plate.
 const following=title.parentElement?.querySelectorAll(':scope > .ai-sheet,:scope > .ai-cargo-right,:scope > .paper-lab')
 const anchor=following?.length?following[following.length-1]:title
 anchor.after(box)
}
export function predict(target:HTMLElement){
 const b=target.closest('button')
 const root=b?.closest<HTMLElement>('.forecast')
 if(!root||!b)return false
 const id=root.dataset.forecast!,item=forecasts.get(id)!
 const output=root.querySelector('output')!
 const input=root.querySelector('input')!
 const value=input.valueAsNumber
 delete root.dataset.result
 if(b.hasAttribute('data-tip')){
   const reveal=b.textContent==='看推导'
   output.textContent=reveal?item.reason+'，答案为 '+item.answer+'。':item.hint+'。'
   b.textContent=reveal?'提示':'看推导'
 }else if(!Number.isInteger(value)){
   output.textContent='先输入一个整数。'
   input.focus()
 }else{
   const passed=value===item.answer
   root.dataset.result=passed?'pass':'retry'
   output.textContent=passed?'✓ 正确。'+item.reason+'。':'再试一次。'+item.hint+'。'
   lastPrediction.value={id,value,passed}
   if(passed)sound('verify')
   recordVisit(id,true)
   bookEvent(passed?'correct':'incorrect','forecast',id)
 }
 return true
}