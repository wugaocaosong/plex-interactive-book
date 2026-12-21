type GroupKind = 'heading' | 'illustration' | 'experiment' | 'code' | 'task' | 'text'
type ReadingGroup = { count: number; kind: GroupKind }

const heading = 'h1,h2,h3,h4,h5,h6,.reader-note-label,.atlas-table-label'
const plate = 'figure,.atlas-plate,.josephus-book-diagram,.monty-door-preview,table'
const example = '.code-example,.source-tabs,pre'
const action = '.activity-invitation,.atlas-chain,.lab-editor,.paper-lab'
const result = '.tutor-trace,.code-output,.code-result,output'
const media = [plate, example, action].join(',')
const clean = (node: HTMLElement) => (node.textContent || '').replace(/\s+/g, '')

// A forced break belongs to the edge it names. A heading marked 'before'
// can still keep its introduction, but a hand-composed leaf is indivisible.
function joins(left: HTMLElement, right: HTMLElement | undefined): right is HTMLElement {
  return !!right && left.dataset.paperBreak !== 'after' && right.dataset.paperBreak !== 'before'
    && right.dataset.spreadStart !== 'true' && !left.matches('.ai-sheet,.bs-sheet')
    && !right.matches('.ai-sheet,.bs-sheet')
}

/**
 * Propose a single reading unit in source order. No measurements or changes
 * to the blocks: the paginator can decline a group that cannot fit on paper.
 * The kind describes the content after any introductory headings.
 */
export function readingGroup(blocks: readonly HTMLElement[], index: number): ReadingGroup {
  if (!blocks[index]) return { count: 1, kind: 'text' }
  let i = index
  const group = (kind: GroupKind) => ({ count: i - index + 1, kind })
  function next() {
    const right = blocks[i + 1]
    return joins(blocks[i], right) ? right : undefined
  }

  while (blocks[i].matches(heading)) {
    if (!next()) return group('heading')
    i++
  }
  const first = blocks[i]
  if (first.matches('.explorer-card') && next()?.matches('.ai-route')) {
    i++
    return group('task')
  }
  const intro = first.tagName === 'P' ? clean(first) : ''
  const follow = next()
  if (intro && follow && !follow.matches(heading)) {
    // Short lead-ins, not arbitrary preceding paragraphs. A short paragraph
    // ending in a question can also introduce a list of possible answers.
    if (follow.matches(action) || follow.matches('.atlas-plate,.josephus-book-diagram,.monty-door-preview')) {
      i++
    } else if (follow.matches(plate) && (intro.length <= 70 ||
      (intro.length <= 180 && /下图|下表|下面的图|如图所示|如表所示/.test(intro)))) {
      i++
    } else if (follow.matches(example) && intro.length <= 160 &&
      (/[:：]$|代码如下|以下代码|如下代码|下面的代码|代码实现|实现如下/.test(intro))) {
      i++
    } else if (follow.matches('ol,ul,.arithmatex,details.success') && intro.length <= 110 &&
      /[？?：:]$/.test(intro)) {
      i++
      return group('task')
    }
  }

  const subject = blocks[i]
  if (subject.matches(example)) {
    if (next()?.matches(result)) i++
    const output = next()
    if (output?.tagName === 'P' && !output.matches(heading)) {
      const text = clean(output)
      if (text.length <= 130 && /^(?:(?:程序|代码)?(?:运行|执行)?(?:输出|结果|返回值)|向以上代码输入)/.test(text)) {
        i++
      } else if (/^提示[：:]/.test(text) && joins(output, blocks[i + 2]) &&
        blocks[i + 2].matches('.activity-invitation')) {
        i += 2
      }
    }
    return group('code')
  }
  if (subject.matches(plate)) {
    if (next()?.matches('figcaption,.figure-caption,.table-caption')) i++
    // Josephus and Monty Hall put the actual invitation after the question.
    while (next()?.matches('.monty-rules-copy')) i++
    const question = next()
    if (question?.tagName === 'P' && !question.matches(heading) &&
      joins(question, blocks[i + 2]) && blocks[i + 2].matches('.activity-invitation')) i++
    if (next()?.matches('.activity-invitation')) {
      i++
      return group('experiment')
    }
    return group('illustration')
  }
  if (subject.matches(action)) {
    if (next()?.matches('.atlas-lab-tip')) i++
    return group('experiment')
  }
  return group(i > index ? 'heading' : 'text')
}

/**
 * A substantial topic is worth starting on a fresh spread. Look only as
 * far as the next peer heading or explicit break. Cap the scan so that
 * long chapters do not add quadratic work to each reader resize.
 */
export function isTopicStart(blocks: readonly HTMLElement[], index: number): boolean {
  const title = blocks[index]
  if (!title?.matches('h1,h2,h3') || title.dataset.paperBreak || title.dataset.spreadStart ||
    blocks[index - 1]?.matches(heading) || title.matches('.atlas-lab-title,.paper-rule')) return false
  let visuals = 0
  let prose = 0
  for (let i = index + 1; i <= index + 8; i++) {
    const node = blocks[i]
    if (!joins(blocks[i - 1], node)) break
    if (node.matches('h1,h2,h3,h4,h5,h6')) {
      if (node.tagName <= title.tagName) break
      continue
    }
    if (node.matches(media)) visuals++
    else if (node.matches('p,ol,ul,blockquote') && !node.matches(heading)) prose += clean(node).length
    if (i >= index + 2 && (prose >= 210 || (visuals >= 1 && prose >= 70) ||
        (visuals >= 2 && prose > 0))) return true
  }
  return false
}
