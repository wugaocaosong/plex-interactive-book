import {test} from 'node:test';
import assert from 'node:assert/strict';
import {inlineExamples} from '../scripts/inline-examples.mjs';

test('each tab group maps to the original Python code and 12 alternate languages',async()=>{
  const examples = await inlineExamples(process.cwd());
  const groups = Object.values(examples).flatMap(page=>Object.values(page));
  assert.equal(groups.length,32);
  for (const group of groups) {
    assert.equal(group[0].language,'python');
    assert.equal(new Set(group.map(x=>x.language)).size,13);
    assert.ok(group.every(x=>x.code && x.line>0));
    assert.ok(!group[0].editor || group[0].editor.includes(group[0].code));
  }
  const [init,access] = Object.values(examples['chapter_array_and_linkedlist/list']);
  assert.ok(access[0].editor.includes(init[0].code));
  const [node] = Object.values(examples['chapter_array_and_linkedlist/linked_list']);
  assert.match(node[0].code, /\n    def __init__\(self, val: int\):/);
  assert.equal(groups.filter(group=>group[0].framework).length,1);
});
