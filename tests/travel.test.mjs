import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {chapterOf,chapters,checks,readRecords,combine} from '../web/.vitepress/theme/travel/contract.ts'

const {pages}=JSON.parse(readFileSync(new URL('../web/public/book/manifest.json',import.meta.url),'utf8'))
const owner='mock-study-owner'
const archive=records=>({format:'plex-fieldnotes',version:1,owner,records})
const question=(chapter,answer,at=Date.now())=>({mode:'question',chapter,section:chapters[chapter].section,at,answer})
const parse=records=>readRecords(archive(records),owner,pages)

test('Every travel destination has its matching section, mission and independently scored question',()=>{
  assert.equal(chapters.length,17)
  assert.equal(checks.length,chapters.length)
  for(const {chapter,section} of chapters){
    const ref=pages.find(p=>p.id===section)
    assert.ok(ref,section)
    assert.equal(chapterOf(ref),chapter)
    const [,answers,right]=checks[chapter]
    assert.ok(answers[right])
    for(const i of answers.keys()){
      const [row]=parse([{...question(chapter,i),correct:i!==right}])
      assert.equal(row.correct,i===right)
      assert.equal(row.section,section)
    }
  }
})

test('Reject malformed, out-of-scope or cross-account records even if an earlier row is valid',()=>{
  const q=question(4,1)
  for(const bad of [null,[],{...q,chapter:0},{...q,section:'unknown'},{...q,at:-1},
    {...q,answer:12},{...q,mode:'experiment',text:'x'.repeat(1201)},{...q,mode:'other'}]){
    assert.throws(()=>parse([q,bad]))
  }
  assert.throws(()=>readRecords(archive([q]),'different',pages))
  assert.throws(()=>parse(Array.from({length:501},()=>q)))
})

test('Import is idempotent across files, preserves other records and keeps the newest 700',()=>{
  const [entry]=parse([question(4,1,1000)])
  const [note]=parse([{...question(4,1,1001),mode:'note',text:'记录一次出列',correct:true}])
  assert.equal(note.correct,undefined)
  const existing=Array.from({length:699},(_,i)=>({...entry,at:i+1,kind:'页边练习'}))
  const merged=combine(existing,[entry,entry,note])
  assert.equal(merged.rows.length,700)
  assert.equal(merged.count,2)
  assert.deepEqual(merged.rows.slice(0,2),[note,entry])
  assert.equal(merged.rows[2].kind,'页边练习')
  assert.equal(combine(merged.rows,[entry,note]).count,0)
  assert.equal(combine(merged.rows,[{...entry,at:1}]).skipped,1)
})
