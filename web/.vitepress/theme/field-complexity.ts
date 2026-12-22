import {studio} from './field-studio'
const base='chapter_computational_complexity/'
const stars=studio({
  section:base+'performance_evaluation',anchor:'blk-e99e07bdf9394c3d',id:'stars',label:'2.1　·　观测记录',
  title:'星星能配几对？',lead:'给每颗星编上号码。先把 1 号与其余各星配对，再从 2 号开始，只找编号更大的星。这样每一对都只出现一次。',
  tip:'如果只想知道有多少对，可以直接算 n(n − 1) ÷ 2。若要列出每一对，能省掉逐对输出的时间吗？',
  task:'逐行数星对',actions:[['next','配下一颗'],['more','换星数'],['formula','用公式']],
  update(root,key){
    let [n,i]=(root.dataset.value||'4,0').split(',').map(Number)
    if(key==='more'){n=n===4?6:4;i=0}
    if(key==='next')i=Math.min(n-1,i+1)
    if(key==='formula')i=n-1
    root.dataset.value=[n,i].join(',')
    const count=i*(2*n-i-1)/2
    const grid=Array.from({length:n*n},(_,j)=>{
      const row=Math.floor(j/n),col=j%n
      return `<b class="${row>=col?'empty':row<i?'gold':''}">${row>=col?'·':row<i?'✦':'✧'}</b>`
    }).join('')
    return [`<div class="fs-stars" style="--n:${n}">${grid}</div>${n} 颗星　·　已配 ${count} 对`,
      i===n-1?`${n} × ${n-1} ÷ 2 = ${count}。算出总数只需固定几步，逐对列出需要 ${count} 次。`:`第 ${i+1} 颗星还能配 ${n-i-1} 对。对角线上的星不能和自己配对。`]
  }
})
const stack=studio({
  section:base+'iteration_and_recursion',anchor:'blk-6de2c56b26a4a550',id:'sumstack',label:'2.2　·　调用栈',art:'journal',
  title:'谁在等待返回？',lead:'要算 S(4) = 4 + 3 + 2 + 1，先把 4 留在这一层，请下一层计算 S(3)。直到 S(1) 直接交回 1。',
  tip:'每次返回，最晚进入的那一层最先离开。试着退回一步，找出哪一层正在等待结果。',
  task:'从 4 加到 1',actions:[['back','上一步'],['next','下一步']],
  update(root,key){
    const t=Math.min(7,Math.max(0,Number(root.dataset.value||0)+(key==='next'?1:key==='back'?-1:0)))
    root.dataset.value=String(t)
    const depth=Math.min(t+1,7-t),k=4-depth,val=k*(k+1)/2
    const layers=Array.from({length:depth},(_,j)=>{
      const a=k+1+j
      return `<b>S(${a})　${a===1?'= 1':a+' + '+(!j&&t>3?val:'S('+(a-1)+')')}</b>`
    }).join('')
    return [`<div class="fs-stack">${layers||'<b>返回 10</b>'}</div>栈深 ${depth}　·　峰值 ${Math.min(t+1,4)}`,
      !depth?'求和完成。4 层调用全部退出，最终结果是 10。':t===3?'到达终止条件。下一步把 1 返回给 S(2)。':t>3?`S(${k}) 返回 ${val}，上一层把它与 ${k+1} 相加。`:`S(${k+1}) 暂停，等待 S(${k})。`]
  }
})
const growth=studio({
  section:base+'time_complexity',anchor:'blk-747f17b8c4255260',id:'growth',label:'2.3　·　增长趋势',art:'ridge',
  title:'输入翻倍，会怎样？',lead:'扫描一排 n 颗星，要读 n 次。扫描边长为 n 的方阵，要读 n² 次。把边长翻一倍，先猜一猜方阵的读数变成多少倍。',
  tip:'蓝线表示 n，金线表示 n²。图中数的是读取次数，实际运行时间还会受机器和实现方式影响。',
  task:'预测方阵读数',actions:[['twice','2 倍'],['four','4 倍'],['change','换起点']],
  update(root,key){
    let [a,b]=(root.dataset.value||'4,0').split(',').map(Number)
    if(key==='change'){a=a===4?8:4;b=0}
    if(key==='twice'||key==='four')b=key==='four'?4:2
    root.dataset.value=[a,b].join(',')
    const n=b?2*a:a,x=(i:number)=>28+16*i,y=(v:number)=>182-v*0.64
    const plot=(p:number,color:string)=>`<polyline points="${Array.from({length:17},(_,i)=>x(i)+','+y(i**p)).join(' ')}" fill="none" stroke="${color}" stroke-width="2.5"/><circle cx="${x(n)}" cy="${y(n**p)}" r="5" fill="${color}"/>`
    return [`<svg viewBox="0 0 310 210" role="img" aria-label="横轴为输入规模，纵轴为读取次数"><path d="M28 12V182H295 M28 18H284 M28 100H284" stroke="currentColor" opacity=".35" fill="none"/><path d="M${x(n)} 18V182" stroke="currentColor" stroke-dasharray="3 4"/>${plot(1,'var(--atlas-blue)')}${plot(2,'#be8426')}<g fill="currentColor" font-size="12"><text x="1" y="22">256</text><text x="1" y="104">128</text><text x="18" y="196">0</text><text x="149" y="196">8</text><text x="276" y="196">16</text></g></svg>一排 ${n} 次　·　方阵 ${n*n} 次`,
      b?(b===4?'预测正确。':'翻倍的是边长。')+`${a*a} → ${n*n}，行数和列数各乘 2，读数就乘 4。`:`边长从 ${a} 变成 ${a*2}，选一个倍数验证。`]
  }
})
const memory=studio({
  section:base+'space_complexity',anchor:'blk-6a42fdafba61557e',id:'peak',label:'2.4　·　空间占用',art:'rocket',
  title:'同时占用多少？',lead:'飞船逐张处理 6 张照片。每张占一个缓冲区。传完就释放，或全部留到任务结束再释放，两种策略的峰值会一样吗？',
  tip:'只计算照片缓冲区。依次复用一个缓冲区的额外空间是 O(1)，同时保留 n 张则是 O(n)。',
  task:'测量内存峰值',actions:[['next','处理一张'],['mode','切换策略']],
  update(root,key){
    let [hold,t]=(root.dataset.value||'0,0').split(',').map(Number)
    if(key==='mode'){hold=1-hold;t=0}
    if(key==='next')t=Math.min(7,t+1)
    root.dataset.value=[hold,t].join(',')
    const peak=hold?Math.min(t,6):Math.min(t,1),used=t===7?0:peak
    return [`<div class="fs-frames">${Array.from({length:6},(_,i)=>`<b class="${i<used?'gold':''}">${i<used?(hold?i+1:t):'·'}</b>`).join('')}</div>${hold?'全部保留':'逐张复用'}　·　当前 ${used}　峰值 ${peak}`,
      t===7?`任务结束，缓冲区全部释放。历史峰值仍是 ${peak}。`:t===6?'照片已处理完。再按一次处理键，观察释放后的峰值。':`已处理 ${t} / 6 张。下一张${hold?'会占用新位置。':'使用同一个位置。'}`]
  }
})
export const complexityLessons=[stars,stack,growth,memory]
