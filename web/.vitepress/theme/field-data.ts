import {studio} from './field-studio'
const base='chapter_data_structure/'
const route=studio({
  section:base+'classification_of_data_structure',anchor:'blk-5da18f53ad322121',id:'dispatch',label:'3.1　·　电报中继',
  title:'信号怎样传递？',lead:'四座电台顺次转发一份电报。给起点多接一条支线，再让末站连回起点。每次接线后，观察从 A 站到其他站的路径。',
  tip:'连线描述电台之间的逻辑关系。即使在内存中把四份记录连续存放，也可以表示一张网。',
  task:'给电台接线',actions:[['line','串联'],['fork','分支'],['loop','闭环']],
  update(root,key){
    const fork=key==='fork'||key==='loop',loop=key==='loop'
    const coords=fork?[[145,25],[65,90],[225,90],[65,155]]:[[25,90],[105,90],[185,90],[265,90]]
    const nodes=coords.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="19" fill="${i?'var(--atlas-tint)':'#f4cf79'}" stroke="var(--atlas-blue)"/><text x="${x}" y="${y+6}" text-anchor="middle" fill="${i?'var(--atlas-ink)':'#152642'}">${'ABCD'[i]}</text>`).join('')
    return [`<svg viewBox="0 0 290 185" aria-label="电台连线" role="img"><path d="${fork?'M65 155V90L145 25L225 90':'M25 90H265'}" fill="none" stroke="var(--atlas-blue)" stroke-width="2"/>${loop?'<path d="M65 155Q150 130 145 25" stroke="#be8426" stroke-width="3" fill="none"/>':''}${nodes}</svg>${loop?'网状结构':fork?'树形结构':'线性结构'}`,
    loop?'A 到 D 既可以直达，也可以经过 B。多出的连线形成了环。':fork?'A 连接 B 和 C，D 挂在 B 下。任意两站之间只有一条简单路径。':'A 到 D 必须经过 B 和 C。选择分支，观察 C 改接哪一站。']
  }
})
const types=studio({
  section:base+'basic_data_types',anchor:'blk-9f36f628bfa9690e',id:'payload',label:'3.2　·　遥测数据',art:'rover',
  title:'电报里装什么？',lead:'探测车每隔一分钟发回三项数据。选一种能直接表达当前含义的基本类型，保留测量中的小数。',
  tip:'这里按数据的含义选类型。实际通信时，还需要约定每项的位宽、单位和取值范围。',
  task:'给数据选类型',actions:[['int','整数'],['float','浮点数'],['bool','布尔值']],
  update(root,key){
    let step=Number(root.dataset.value||0)
    const fields=['接收包数　42','温度　−3.5 ℃','天线已展开　是']
    const why=['包数是非负整数。','需要保留半度的差别。','天线状态只有是和否。']
    let note='先看这项数据是否需要小数。'
    if(step<3&&key!=='reset'){
      const ok=key===['int','float','bool'][step]
      note=(ok?'正确。':'再想想。')+why[step]
      if(ok)step++
    }
    root.dataset.value=String(step)
    return [`<div class="fs-stack">${fields.map((f,i)=>`<b style="opacity:${i>step?.45:1}">${f}　${i<step?'✓':i===step?'←':''}</b>`).join('')}</div>已识别 ${step} / 3`,step===3?'全部匹配。整数记数量，浮点数记温度，布尔值记录开关状态。':note]
  }
})
const bits=studio({
  section:base+'number_encoding',anchor:'blk-01d66e6eef3a098a',id:'switches',label:'3.3　·　八位接收机',art:'journal',
  title:'一串比特，两种读法',lead:'同一串 0 和 1，按无符号整数读，最高位的权重是 128。按八位补码读，这一位的权重变为 −128。',
  tip:'点最左侧的开关。再从全 0 开始，只打开最高位，能不能调出补码能表示的最小值？',
  task:'拨动八位开关',actions:[['clear','全 0'],['all','全 1']],
  update(root,key){
    let n=Number(root.dataset.value??154)
    if(key.startsWith('bit'))n^=1<<Number(key.slice(3))
    if(key==='clear')n=0
    if(key==='all')n=255
    root.dataset.value=String(n)
    const toggles=[...n.toString(2).padStart(8,'0')].map((v,i)=>`<button type="button" data-field-key="bit${7-i}" aria-pressed="${v==='1'}" aria-label="第 ${7-i} 位"><small>${1<<(7-i)}</small><i></i>${v}</button>`).join('')
    return [`<div class="fs-bits">${toggles}</div>无符号　${n}<br>八位补码　${n>=128?n-256:n}`,
      n===128?'找到了！10000000 表示 −128，八位补码的最小值。':n>=128?`最高位为 1。补码读数为 ${n} − 256 = ${n-256}。`:'最高位为 0，两种读法得到相同的值。']
  }
})
const tape=studio({
  section:base+'character_encoding',anchor:'blk-700da697c51bf44b',id:'telegram',label:'3.4　·　星际电报',art:'rocket',
  title:'一颗星占几字节？',lead:'同一个字符有自己的 Unicode 码点。发报时，接收机按 UTF-8 规则把码点转换成一串字节。每行纸带记录一个字节。',
  tip:'实心孔表示 1，空心孔表示 0。对比星和火箭的第一行，多字节序列开头连续的 1 有几个？',
  task:'打印编码纸带',actions:[['a','A'],['star','星'],['ship','🚀']],
  update(root,key){
    const char=key==='a'?'A':key==='ship'?'🚀':'星'
    const bytes=new TextEncoder().encode(char)
    const rows=Array.from(bytes,b=>`<div><b>${b.toString(16).toUpperCase().padStart(2,'0')}</b>${[...b.toString(2).padStart(8,'0')].map(d=>`<i>${d==='1'?'●':'○'}</i>`).join('')}</div>`).join('')
    return [`${char}　U+${char.codePointAt(0)!.toString(16).toUpperCase().padStart(4,'0')}<div class="fs-tape">${rows}</div>UTF-8　${bytes.length} 字节`,
      bytes.length===1?'A 在 ASCII 范围内。最高位是 0，一个字节就够。':`首字节以 ${'1'.repeat(bytes.length)}0 开头，共 ${bytes.length} 字节。后续字节都以 10 开头。`]
  }
})
export const dataLessons=[route,types,bits,tape]
