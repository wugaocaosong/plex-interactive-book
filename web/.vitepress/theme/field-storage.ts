import {studio} from './field-studio'

const base='chapter_array_and_linkedlist/'
const relay=studio({
  section:base+'linked_list',anchor:'blk-5d87346be9751dc7',id:'relay',label:'4.2　·　中继卫星',art:'relay-art',
  title:'插入一座中继站',lead:'电报沿 A → B → C 传递。要把 X 插在 A 后面，你只持有 A 和 X，手上没有 B 的地址。怎么保证后半段始终可达？',
  tip:'“保存后继”执行 X.next = A.next。“改接入口”执行 A.next = X。试试交换顺序，观察从 A 能走到哪里。',
  task:'接通 A 与 X',actions:[['save','保存后继'],['link','改接入口'],['undo','撤回']],
  update(root,key){
    let path=root.dataset.value||''
    if(key==='undo')path=path.slice(0,-1)
    if(path.length<2&&(key==='save'||key==='link')&&!path.includes(key[0]))path+=key[0]
    root.dataset.value=path
    const lost=path.startsWith('l'),saved=path.startsWith('s'),connected=path.includes('l')
    const node=(x:number,y:number,label:string)=>`<g transform="translate(${x} ${y})"><rect x="-23" y="-16" width="46" height="32" rx="5" stroke="currentColor" fill="${label==='X'?'#f5ce7e':'var(--atlas-tint)'}"/><text text-anchor="middle" y="6" fill="${label==='X'?'#163251':'currentColor'}">${label}</text></g>`
    const wire=(d:string)=>`<path d="${d}" fill="none" stroke="currentColor" stroke-width="2.2"/>`
    const diagram=`<svg viewBox="0 0 320 175" aria-label="链表连接" role="img">
    ${connected?wire('M36 113Q38 49 75 49M65 43L75 49L65 55'):wire('M59 129H140M130 123L140 129L130 135')}
    ${saved?wire('M122 49Q165 49 165 112M159 102L165 112L171 102'):path==='ls'?wire('M83 33C45 -5 156 -5 115 33M114 23L115 33L125 30'):''}
    ${node(36,129,'A')}${node(99,49,'X')}<g opacity="${lost?.38:1}">${wire('M188 129H258M248 123L258 129L248 135')}${node(165,129,'B')}${node(282,129,'C')}</g></svg>`
    const steps:Record<string,string[]>={
      '':['A → B → C','先选一条指令。X 的后继目前为空。'],
      s:['A → B → C','X 已记住 B 的地址。现在可以改写 A 的后继。'],
      l:['A → X → 空','断链了！B 和 C 已从 A 不可达。此时再保存，X 会指向谁？'],
      ls:['A → X → X …','X 指向了自己。撤回两步，先保存 A 原来的后继。'],
      sl:['A → X → B → C','接通了！已知前驱 A，插入只需改写两个指针。']
    }
    return [diagram+steps[path][0],steps[path][1]]
  }
})

function slots(size:number,count:number,focus:number,start=1){
  return `<div class="st-bay" style="--size:${size}">${Array.from({length:size},(_,i)=>`<b class="${i===focus?'current':i>=count?'vacant':''}">${i<count?i+start:'·'}</b>`).join('')}</div>`
}
const bay=studio({
  section:base+'list',anchor:'blk-dac5f32c95b46e20',id:'bay',label:'4.3　·　货舱调度',art:'rocket',
  title:'货舱满了怎么办？',lead:'列表已有 3 箱货物，容量是 4。每步追加一箱。如果旧舱已满，就先申请两倍大的新舱，再依次复制旧箱，最后写入新箱。',
  tip:'留意第 5 箱和第 6 箱各要写几次。单次扩容需要 O(n) 时间，按倍数扩容时，尾部追加的均摊时间为 O(1)。',
  task:'把货舱扩大一倍',actions:[['prev','上一步'],['next','下一步'],['finish','装满']],
  update(root,key){
    const t=key==='finish'?10:Math.max(0,Math.min(10,Number(root.dataset.value||0)+(key==='prev'?-1:key==='next'?1:0)))
    root.dataset.value=String(t)
    const copying=t>=2&&t<=6,n=t<2?3+t:copying?4:t-2
    const view=copying?`原舱${slots(4,4,t-2)}↓　已复制 ${t-2} / 4${slots(8,t-2,t-3)}`:slots(t<2?4:8,n,n-1)
    return [`${view}长度 ${n}　·　容量 ${t<7?4:8}`,
      t===0?'还有一个空位。下一箱可以直接写入。':t===1?'第 4 箱写入一次。再追加就要申请新空间。':copying?(t===6?'复制完成。下一步切换到新舱、释放旧舱并写入第 5 箱。':'扩容中，列表仍由原舱提供数据。下一步复制第 '+(t-1)+' 箱。'):t===7?'追加第 5 箱共写了 5 次，其中 4 次用于复制。':t===10?'新舱也满了。下一次追加时容量将变为 16。':'第 '+n+' 箱只写一次，无需搬迁。']
  }
})
const cache=studio({
  section:base+'ram_and_cache',anchor:'blk-0c967b228249e7d8',id:'cacheline',label:'4.4　·　存储实验',art:'journal',
  title:'一次带回四格',lead:'假设缓存只能容纳一行，每行刚好装下 4 个元素。第一次访问时缓存为空。未命中时，整行一起装入，替换旧行。',
  tip:'两种顺序都读完同样的 8 个元素。交错读取会反复替换缓存行。在真实机器上，行数、布局和预取都会影响结果。',
  task:'比较缓存命中率',actions:[['next','读取'],['mode','换顺序'],['finish','读完']],
  update(root,key){
    let [mode,t]=(root.dataset.value||'0,0').split(',').map(Number)
    if(key==='mode'){mode=1-mode;t=0}
    if(key==='next')t=Math.min(8,t+1)
    if(key==='finish')t=8
    root.dataset.value=[mode,t].join(',')
    const order=mode?[0,4,1,5,2,6,3,7]:[0,1,2,3,4,5,6,7]
    let row=-1,hits=0,hit=false
    for(const index of order.slice(0,t)){
      const next=Math.floor(index/4)
      hit=next===row
      if(hit)hits++
      row=next
    }
    return [`${mode?'交错':'顺序'}　${order.join(' ')}<div class="st-memory">${[0,1].map(i=>`<div class="${row===i?'resident':''}">${slots(4,4,order[t-1]-4*i,i*4)}</div>`).join('')}</div>命中 ${hits}　·　未命中 ${t-hits}`,
      !t?'先读下标 0。金色边框标出当前驻留在缓存中的一行。':t===8?`命中率 ${hits/8*100}%。换一种读取顺序，比较相同数据的命中率。`:`下标 ${order[t-1]} ${hit?'命中，直接读取。':'未命中，装入下标 '+row*4+' 至 '+(row*4+3)+'。'}接下来读 ${order[t]}。`]
  }
})
export const storageLessons=[relay,bay,cache]
