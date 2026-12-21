import { test } from 'node:test'
import assert from 'node:assert/strict'
import { isTopicStart, readingGroup } from '../web/.vitepress/theme/reading-groups.ts'

// Only tag names, simple classes and the page-break attributes are needed.
// Freeze each source block to catch accidental mutations during pagination.
function block(selector, textContent = '', dataset = {}) {
  const [tag, ...classes] = selector.split('.')
  return Object.freeze({
    tagName: tag.toUpperCase(), textContent, dataset: Object.freeze(dataset),
    matches: list => list.split(',').some(name => name === tag ||
      (name.startsWith('.') && classes.includes(name.slice(1)))),
  })
}

const title = block('h2', '数组常用操作')
const topic = block('h3', '插入元素')
const lead = block('p', '如下图所示，要在数组中间插入一个元素，需要先腾出位置。')
const diagram = block('figure', '数组插入元素示例')
const code = block('div.code-example', 'nums[index] = num')
const invite = block('div.activity-invitation', '进入实验')
const expectGroup = (items, count, kind) =>
  assert.deepEqual(readingGroup(Object.freeze(items), 0), { count, kind })

test('keep consecutive headings with the first semantic body, never the next topic', () => {
  expectGroup([title, topic, lead, diagram, block('h3', '删除元素')], 4, 'illustration')
  expectGroup([title, topic, lead, block('p', '新段落')], 3, 'heading')
  expectGroup([block('p.reader-note-label', '小提示'), lead], 2, 'heading')
  expectGroup([title, block('p.atlas-table-label', '表　常用术语'), block('table')], 3, 'illustration')
})

test('inline and detached captions stay with their own illustration', () => {
  expectGroup([diagram, block('figcaption', '示例'), lead], 2, 'illustration')
  expectGroup([lead, diagram, block('p', '观察上图，首个元素的索引为 0。')], 2, 'illustration')
  expectGroup([block('p', '独立的上一段。'.repeat(20)), diagram], 1, 'text')
  expectGroup([block('p', '如图所示，' + '说明。'.repeat(30)), block('figure.step-player')], 2, 'illustration')
})

test('associate code with its introduction, trace or output, not the next explanation', () => {
  const trace = block('div.tutor-trace', '查看执行过程')
  expectGroup([topic, block('p', '代码如下所示：'), code, trace, lead], 4, 'code')
  expectGroup([code, block('p', '运行结果为 4。'), topic], 2, 'code')
  expectGroup([code, block('output', '4')], 2, 'code')
  expectGroup([code, block('p', '下图展示了以上代码的执行过程。'), diagram], 1, 'code')
  expectGroup([block('pre'), block('p', '提示：数到第三个人。'), invite], 3, 'code')
})

test('group complete activity questions with controls and preserve the next explanation', () => {
  expectGroup([block('div.josephus-book-diagram'), block('p', '最后留下的是几号探险员？'), invite], 3, 'experiment')
  expectGroup([block('figure.monty-door-preview'), block('p.monty-rules-copy'),
    block('p.monty-rules-copy'), invite], 4, 'experiment')
  expectGroup([block('h2.atlas-lab-title'), block('p.atlas-lab-task', '预测下一站。'),
    block('div.atlas-chain'), block('p.atlas-lab-tip'), lead], 4, 'experiment')
  expectGroup([block('p', '有几种做法？'), block('ol'), lead], 2, 'task')
})

test('forced breaks and existing spread leaves always stop automatic bindings', () => {
  expectGroup([block('h2', '标题', {paperBreak:'before'}), lead, diagram], 3, 'illustration')
  expectGroup([title, block('p', '正文', {paperBreak:'after'}), diagram], 2, 'heading')
  expectGroup([title, block('p', '正文', {paperBreak:'before'})], 1, 'heading')
  expectGroup([lead, block('figure', '', {spreadStart:'true'})], 1, 'text')
  for (const cls of ['ai-sheet', 'bs-sheet']) {
    const page = block('section.' + cls)
    expectGroup([title, page], 1, 'heading')
    expectGroup([page, lead, diagram], 1, 'text')
  }
})

test('promote substantial topics only, never chain subtitles or borrow later content', () => {
  const enough = [topic, lead, diagram, block('p', '观察每次变化。'), code]
  assert.equal(isTopicStart(enough, 0), true)
  assert.equal(isTopicStart([title, ...enough], 0), true)
  assert.equal(isTopicStart([title, ...enough], 1), false)
  assert.equal(isTopicStart([topic, lead, ...enough], 0), false)
  assert.equal(isTopicStart([topic, lead, block('figure', '', {paperBreak:'before'}), code], 0), false)
  assert.equal(isTopicStart([block('h4'), ...enough.slice(1)], 0), false)
  assert.equal(isTopicStart([topic, lead], 0), false)
  assert.equal(isTopicStart([title, block('p', '段落。'.repeat(45)), block('ul', '列表。'.repeat(35))], 0), true)
})
