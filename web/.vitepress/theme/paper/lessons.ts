import type {FieldKind} from './leaves'
type Trial=[question:string,choices:string[],correct:number,explanation:string]
export interface Lesson {
  lead:string
  frames:[string,string][]
  trials:[Trial,Trial]
  code:string
}
export const lessons:Record<Exclude<FieldKind,'dock'|'atlas'|'steps'|'mint'>,Lesson>={
  guide:{
    lead:'先猜一遍，再用手里的证据改答案。试着跟踪三个货箱。',
    frames:[['1　2　3','把三个箱子依次摞起来。'],['3 ↑　2　1','只能从顶部取，最后放上去的 3 号先离开。'],['1 ←　2　3','改成排队，从队首取，最先到的 1 号先离开。']],
    trials:[['把 4 号再摞上去，先取谁？',['1 号','4 号'],1,'4 号在最上面。'],['把 4 号排到队尾，先取谁？',['1 号','4 号'],0,'队尾变化，队首没变。']],
    code:'预测　写下第一个离开的编号\n›验证　改变取货口，逐次观察\n迁移　增加一个箱子再试'
  },
  order:{
    lead:'着陆器离地 8 米。每次下降 3 米，最后一次只走剩下的距离。',
    frames:[['8 → 5','先读高度，选择 3 米。'],['5 → 2','还够再走 3 米。'],['2 → 0','最后只走 2 米。到 0 就停止。']],
    trials:[['若还剩 1 米，该下降多少？',['3 米','1 米','0 米'],1,'最后一步取剩余高度与步长的较小值。'],['从 10 米开始要下降几次？',['3 次','4 次','5 次'],1,'高度依次变为 7、4、1、0。']],
    code:'height = 8\nwhile height > 0:\n›    height -= min(height, 3)'
  },
  growth:{
    lead:'逐个检查与不断对半缩小，哪一种受规模翻倍的影响更小？',
    frames:[['8 → 4 → 2 → 1','8 个候选，逐个检查最多 8 次，对半缩到 1 个只需 3 轮。'],['16 → 8 → … → 1','16 个候选，对半缩到 1 个只需 4 轮。'],['32 → 16 → … → 1','规模又翻倍。逐个最多 32 次，对半只要 5 轮。']],
    trials:[['64 个候选，对半缩到 1 个要几轮？',['5','6','8'],1,'64 先变成 32，之后还有 5 轮。'],['从 64 增至 128，逐个检查最多增加几次？',['1','32','64'],2,'最坏情况下每个都要查，增加 64 次。']],
    code:'n, rounds = 32, 0\nwhile n > 1:\n›    n //= 2\n    rounds += 1'
  },
  types:{
    lead:'同一艘飞船传回三条消息。先看数据要表达什么，再决定怎样存。',
    frames:[['12　→　int','12 节电池，用整数计数。'],['−2.5　→　float','温度有小数部分。'],['True　→　bool','舱门是否关闭，只有两种状态。']],
    trials:[['编号 007 要保留前导零，选什么？',['int','str','bool'],1,'编号按文本保存，前导零才不会消失。'],['是否需要返航，选什么？',['bool','float','str'],0,'只有是和否两个值。']],
    code:'cells = 12\ntemperature = -2.5\nclosed = True\n›label = "007"'
  },
  insert:{
    lead:'已有 A、B、C 三段舱体。已知 A 的位置，在它后面接入 X。',
    frames:[['A　B　C　·','连续空间的空位在末端。'],['A　·　B　C','先把 C、B 依次右移，再填 X。'],['A → X → B → C','链表先把 X 接到 B，再让 A 指向 X。']],
    trials:[['数组这次搬了几个原元素？',['1','2','3'],1,'只有 B 和 C 右移。'],['单链表要设置几条 next 连线？',['1','2','3'],1,'X 指向 B，A 指向 X。']],
    code:'items = ["A", "B", "C"]\n›items.insert(1, "X")\n# 已知节点 a 和新节点 x\nx.next = a.next\na.next = x'
  },
  bucket:{
    lead:'五个储物桶从 0 编到 4。用编号除以 5 的余数决定放在哪一桶。',
    frames:[['7 % 5 → 2','把 7 放入 2 号桶。'],['12 % 5 → 2','12 也在 2 号桶。保留两条记录。'],['2　│　7 → 12','找 12 时先到 2 号桶，再依次核对编号。']],
    trials:[['17 应放进几号桶？',['1','2','3'],1,'17 除以 5 余 2。'],['同桶里有 7、12，查 22 能命中吗？',['能','不能'],1,'桶号相同，记录的编号仍不同。']],
    code:'bins = [[] for _ in range(5)]\nfor key in [7, 12]:\n›    bins[key % 5].append(key)\nfound = 22 in bins[22 % 5]'
  },
  heap:{
    lead:'大顶堆的父节点不小于孩子。新来的 9 从数组末尾出发。',
    frames:[['8　5　7　9','下标从 0 开始，9 的下标是 3。'],['8　9　7　5','9 比父节点 5 大，交换一次。'],['9　8　7　5','9 再与 8 交换，到达堆顶。']],
    trials:[['9 一共上浮几次？',['1','2','3'],1,'先越过 5，再越过 8。'],['末尾再加入 6，先与谁比较？',['9','8','7'],1,'下标 4 的父节点下标为 1，值为 8。']],
    code:'a = [8, 5, 7, 9]\ni = len(a) - 1\nwhile i > 0:\n›    p = (i - 1) // 2\n    if a[p] >= a[i]: break\n    a[p], a[i] = a[i], a[p]\n    i = p'
  },
  graph:{
    lead:'A 连着 B、C，B 连着 D。按字母顺序选邻居，两种走法在哪里分开？',
    frames:[['D — B — A — C','从 A 出发，先发现 B、C。'],['A → B → C → D','广度优先，先处理同层的 C。'],['A → B → D → C','深度优先，沿 B 先走到 D。']],
    trials:[['广度优先时，B 之后访问谁？',['A','C','D'],1,'C 比 D 早入队。'],['深度优先时，B 之后访问谁？',['D','C','A'],0,'沿着当前分支先走到 D。']],
    code:'from collections import deque\ng = {"A":"BC","B":"AD","C":"A","D":"B"}\nq, seen = deque("A"), {"A"}\nwhile q:\n›    u = q.popleft()\n    for v in g[u]:\n        if v not in seen:\n            seen.add(v)\n            q.append(v)'
  },
  edge:{
    lead:'三个 5 挨在一起。找最左边的一个，遇到相等时还要继续向左。',
    frames:[['2　5　5　5　9','下标从 0 开始。中点是下标 2，值为 5。'],['2　5　│　5','保留下标 2 作为候选，再看左边。下标 1 也等于 5。'],['2　│　5','下标 0 的值小于 5。左端收缩到 1，找到边界。']],
    trials:[['第一个 5 的下标是？',['0','1','2'],1,'下标 1 左边的值小于 5。'],['第一个不小于 6 的下标是？',['2','3','4'],2,'三个 5 都不够大，9 在下标 4。']],
    code:'a = [2, 5, 5, 5, 9]\nlo, hi = 0, len(a)\nwhile lo < hi:\n    m = (lo + hi) // 2\n    if a[m] < 5: lo = m + 1\n›    else: hi = m'
  },
  sort:{
    lead:'左侧三张牌已经有序。拿起最后的 3，给它腾出恰好的位置。',
    frames:[['2　4　7　│　3','暂存 3，先看 7。'],['2　4　·　7','7 大于 3，向右挪一格。'],['2　3　4　7','4 也右移。遇到 2 就停，把 3 放下。']],
    trials:[['原来的牌移动了几张？',['1','2','3'],1,'只有 7 和 4 移动。'],['再来一张 4，怎样保持稳定？',['放旧 4 前','放旧 4 后'],1,'只移动严格更大的牌，相等的牌保持原来顺序。']],
    code:'a = [2, 4, 7, 3]\nx, i = a[-1], len(a)-1\n›while i and a[i-1] > x:\n    a[i] = a[i-1]\n    i -= 1\na[i] = x'
  },
  tower:{
    lead:'三只圆盘从 A 移到 C。一次只搬一个，大盘不能压在小盘上。',
    frames:[['A → B　× 3','借助 C，把上面两只盘挪到 B，共 3 步。'],['A → C　× 1','最大盘现在可以直接去 C。'],['B → C　× 3','把两只小盘搬到 C，再用 3 步。']],
    trials:[['移动三只盘最少要几步？',['5','6','7'],2,'3 加 1 再加 3，共 7 步。'],['换成四只盘呢？',['12','15','16'],1,'两个三盘任务，中间搬一次最大盘。']],
    code:'def moves(n):\n    if n == 0: return 0\n›    return 2 * moves(n-1) + 1\nprint(moves(3))'
  },
  undo:{
    lead:'用 2、3、4 凑出 6，每个数只能用一次。走不通了，撤销最后的选择。',
    frames:[['2 + 3 → 5','只剩 4。加上它就超过 6。'],['2 + 3 → 2','撤销 3，保留更早选中的 2。'],['2 + 4 → 6','在同一个岔路口改选 4，刚好凑齐。']],
    trials:[['从 2、3 回退一步，留下什么？',['2','3','空'],0,'只撤销最近加入的 3。'],['改成凑 7，哪个分支可行？',['2 和 3','2 和 4','3 和 4'],2,'撤销 2 后，从 3 开始试。']],
    code:'path = [2]\npath.append(3)\n›path.pop()\npath.append(4)\nprint(sum(path))'
  },
  terms:{
    lead:'从熟悉的动作反查术语。先看操作发生在哪里，再看英文名。',
    frames:[['入栈　push','把新元素放到栈顶。'],['出栈　pop','取走栈顶元素。'],['查看　peek','只读栈顶，栈的长度不变。']],
    trials:[['只看顶部编号，用哪个动作？',['push','peek','pop'],1,'peek 只读，不移除。'],['移走顶部元素呢？',['pop','push','peek'],0,'pop 会移除栈顶。']],
    code:'push　放入\n›peek　查看\npop　取出'
  }
}
export function examples(k:FieldKind,order:number,step:number,total:number):string[]{
  switch(k){
    case 'dock':return ['同样装入三个货箱，观察两种取法。','from collections import deque\ns = [1, 2, 3]\nq = deque(s)\n›print(s.pop())\nprint(q.popleft())','列表末端取出 3，双端队列从左端取出 1。']
    case 'atlas':{
      const lines=['    visit(2*i)','    visit(2*i+1)']
      lines.splice(order,0,'›    print(i)')
      return ['根节点的记录时机决定遍历顺序。','def visit(i):\n    if i > 7: return\n'+lines.join('\n')+'\nvisit(1)','这里的节点按层编号。左孩子是 2i，右孩子是 2i + 1。']
    }
    case 'steps':return ['原地不动也算一种走法。','a, b = 1, 1\nfor i in range(2, '+(step+1)+'):\n›    a, b = b, a + b\nprint(b)','每轮只保留最近两阶的走法数。']
    case 'mint':return ['先选最大面值，再用动态规划核对最少枚数。','n = '+total+'\ncoins = [4, 3, 1]\nr = n\nfor c in coins:\n    print(c, r // c)\n    r %= c\nd = [0]\nfor i in range(1, n+1):\n›    d.append(1 + min(d[i-c] for c in coins if c <= i))\nprint(d[n])','逐个考虑最后一枚硬币，选出枚数最少的组合。']
    default:return [lessons[k].lead,lessons[k].code,lessons[k].frames[2][1]]
  }
}
