// Offline validation for the five classroom tasks. No SDK, network or runtime dependencies.
import {randomInt} from 'node:crypto'
import {existsSync,readFileSync,writeFileSync,mkdirSync,realpathSync} from 'node:fs'
import {isAbsolute,join,relative,resolve,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'

const root=realpathSync(fileURLToPath(new URL('..',import.meta.url)))
const header='code,stage,day,q04,q06,q07,q13,q14'
const stages={pre:'前测',post:'即时后测',transfer:'一周迁移测'}
const tasks=['总分 / 10','04 环形删除','06 哈希冲突','07 搜索树','13 回溯','14 整件背包']
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const token=/^T-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/
const minimum=5
function requireExternal(dir){
  const path=realpathSync(dir)
  const suffix=relative(root,path)
  if(!isAbsolute(suffix)&&suffix!=='..'&&!suffix.startsWith('..'+sep))throw Error('为避免误提交，实测文件请放在仓库之外的本机私有目录。')
}
function makeRows(n){
  const part=()=>Array.from({length:4},()=>alphabet[randomInt(alphabet.length)]).join('')
  const ids=new Set()
  while(ids.size<n)ids.add('T-'+part()+'-'+part())
  const lines=Object.keys(stages).flatMap(k=>[...ids].map(code=>code+','+k+',,,,,,'))
  return {ids:[...ids],csv:[header,...lines,''].join('\r\n')}
}
function prepare(n,out){
  if(!Number.isInteger(n)||n<1||n>500||!out)throw Error('请指定 1 至 500 人和一个新的私有目录。')
  const dest=resolve(out)
  if(existsSync(dest))throw Error('输出目录已存在。请换一个新目录，避免覆盖其他班次。')
  requireExternal(resolve(dest,'..'))
  mkdirSync(dest)
  requireExternal(dest)
  const {ids,csv}=makeRows(n)
  const body=ids.map(id=>'<article><span>PLEX　·　个人测评代号</span><b>'+id+'</b><small>三次用同一张卡，请妥善保管。勿写姓名。</small></article>').join('')
  writeFileSync(join(dest,'cards.html'),'<!doctype html><html lang="zh"><meta charset="utf-8"><title>PLEX · 裁切代号卡</title><style>@page{size:A4;margin:12mm}body{margin:0;color:#102c54;font:14px sans-serif}article{box-sizing:border-box;display:inline-flex;flex-direction:column;gap:3mm;width:50%;padding:6mm;border:1px dashed #9e9074;break-inside:avoid}b{font:700 26px monospace;letter-spacing:2px}</style><body>'+body+'</body></html>',{flag:'wx'})
  writeFileSync(join(dest,'scores.csv'),'\ufeff'+csv,{flag:'wx'})
  console.log('已生成 '+n+' 张可裁切代号卡和空白 scores.csv。打印 cards.html 后打乱发放。')
}
function parse(raw){
  const lines=raw.replace(/^\uFEFF/,'').trimEnd().split(/\r?\n/)
  if(lines.shift()!==header)throw Error('只接受原始表头 '+header+'。请移除其他列。')
  const people=new Map()
  lines.forEach((line,i)=>{
    const fail=msg=>{throw Error('第 '+(i+2)+' 行有误。'+msg)}
    const [id,stage,day,...scores]=line.split(',')
    if(!token.test(id)||!Object.hasOwn(stages,stage)||scores.length!==5)fail('请核对随机代号、阶段和列数，勿填身份信息。')
    if(!people.has(id))people.set(id,{})
    const person=people.get(id)
    if(Object.hasOwn(person,stage))fail('同一代号和阶段只能有一行。')
    if(day===''&&scores.every(s=>s==='')){person[stage]=null;return}
    if(stage==='transfer'?!/^[678]$/.test(day):day!=='0')fail('前后测填 0，迁移测填 6、7 或 8。缺测请清空日期和五个分数。')
    if(scores.some(s=>!/^[012]$/.test(s)))fail('每项须为 0、1 或 2。缺测请清空日期和五个分数。')
    const values=scores.map(Number)
    person[stage]=[values.reduce((a,b)=>a+b,0),...values]
  })
  if(!people.size||people.size>500)throw Error('请使用 1 至 500 张原始代号卡。')
  if([...people.values()].some(p=>Object.keys(p).length!==3))throw Error('每张代号卡都应保留三行，包括缺测行。请核对错填代号或误删行。')
  return [...people.values()]
}
const mean=xs=>xs.reduce((a,b)=>a+b,0)/xs.length
const sd=xs=>{const avg=mean(xs);return Math.sqrt(xs.reduce((s,x)=>s+(x-avg)**2,0)/(xs.length-1))}
function summarize(rows){
  const entered=rows.filter(p=>p.pre||p.post||p.transfer)
  const all=entered.filter(p=>p.pre&&p.post&&p.transfer)
  const text=['# PLEX 五站课堂测评汇总','',
   '已发代号以至少交回一次测评为准。未使用的卡片不计入人数。','',
   '参与 '+entered.length+' 人，三次均完成 '+all.length+' 人。','']
  for(const [stage,name] of Object.entries(stages)){
    const xs=entered.filter(p=>p[stage])
    text.push('- '+name+' '+xs.length+' 人'+(xs.length>=minimum?'，平均总分 '+mean(xs.map(p=>p[stage][0])).toFixed(2):'，不足 5 人，隐藏分数。'))
  }
  const compare=(from,to,complete=false)=>{
    const cohort=(complete?all:entered).filter(p=>p[from]&&p[to])
    text.push('','## '+stages[from]+' → '+stages[to]+(complete?'（仅三次均完成者）':''),'','匹配 '+cohort.length+' 人。','')
    if(cohort.length<minimum){text.push('不足 5 对，隐藏分数。');return}
    text.push('|任务|起点均分|终点均分|平均变化|变化标准差|','|---|---:|---:|---:|---:|')
    tasks.forEach((name,i)=>{
      const base=cohort.map(p=>p[from][i]),end=cohort.map(p=>p[to][i])
      const diff=end.map((n,j)=>n-base[j])
      text.push('|'+name+'|'+[mean(base),mean(end),mean(diff),sd(diff)].map(n=>n.toFixed(2)).join('|')+'|')
    })
  }
  compare('pre','post');compare('post','transfer');compare('pre','transfer',true)
  text.push('','各题满分 2。变化按同一人终点减起点计算，标准差采用样本公式。不同对照可能有不同参与者。','',
    '迁移任务采用新情境，卷间难度尚未标定。结果仅描述这一组答卷，不能直接推断教材因果效果。','')
  return text.join('\n')
}
function verify(){
  // Generated in memory only. These deterministic scores model edge cases, never field evidence.
  const {csv,ids}=makeRows(7)
  assert.equal(new Set(ids).size,7)
  assert.match(summarize(parse(csv)),/参与 0 人/)
  const rows=csv.trimEnd().split('\r\n').map((line,i)=>{
    if(!i)return line
    const [c,stage]=line.split(',')
    if((stage==='post'&&c===ids[6])||(stage==='transfer'&&c===ids[5]))return line
    return [c,stage,...{pre:[0,0,0,0,0,0],post:[0,1,1,1,1,1],transfer:[7,2,2,2,2,2]}[stage]].join(',')
  })
  const sample=rows.join('\n')
  const report=summarize(parse(sample))
  assert.match(report,/参与 7 人，三次均完成 5 人/)
  assert.match(report,/匹配 6 人/)
  assert.ok(report.includes('|总分 / 10|0.00|5.00|5.00|0.00|'))
  assert.ok(report.includes('|总分 / 10|5.00|10.00|5.00|0.00|'))
  assert.ok(report.includes('|总分 / 10|0.00|10.00|10.00|0.00|'))
  assert.equal(sd([0,1,2]),1)
  assert.ok(ids.every(c=>!report.includes(c)))
  assert.doesNotMatch(summarize(parse(sample).slice(0,4)),/平均总分|平均变化/)
  for(const invalid of [
    sample.replace('q04','student_id'),sample.replace('pre,0,0','pre,0,3'),sample.replace('post,0,1','post,0,'),
    sample.replace(ids[0],'真实姓名'),sample.replace('transfer,7','transfer,1'),sample+'\n'+rows[1],rows.slice(0,-1).join('\n')
  ])assert.throws(()=>parse(invalid))
  console.log('自检通过。合成数据仅在内存中验证了配对、缺测、分数、日期、重复行、列名、代号和小样本隐藏规则。')
}
try{
  const [cmd,first,second]=process.argv.slice(2)
  if(cmd==='--self-test')verify()
  else if(cmd==='--prepare')prepare(Number(first),second)
  else if(cmd==='--report'&&first){
    requireExternal(first)
    console.log(summarize(parse(readFileSync(first,'utf8'))))
  }
  else throw Error('使用 --self-test、--prepare 人数 新目录 或 --report scores.csv')
}catch(error){
  console.error(error.code?'文件读写失败，请检查路径和权限。':error.message)
  process.exitCode=1
}
