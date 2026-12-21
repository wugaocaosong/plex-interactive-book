import { highlightTree, tagHighlighter, tags } from '@lezer/highlight'
import { parser } from '@lezer/python'

// Share the editor's Python grammar without mounting an editor on every leaf.
const ink = tagHighlighter([
  { tag: [tags.keyword, tags.bool, tags.null], class: 'py-keyword' },
  { tag: [tags.number, tags.string], class: 'py-value' },
  { tag: [tags.function(tags.variableName), tags.definition(tags.variableName)], class: 'py-name' },
  { tag: tags.comment, class: 'py-comment' },
])

/** Static, cloned book content only. Keep text offsets and code indices intact. */
export function decorateAtlasCode(root: HTMLElement) {
  if (!root.dataset.section?.startsWith('chapter_')) return
  // The source stores each table's caption as a separate paragraph with
  // its own bookmark ID. Mark it as a heading without combining the blocks.
  for (const table of root.querySelectorAll('table[data-block]')) {
    const caption = table.previousElementSibling
    if (caption?.matches('p[align="center"][data-block]')) caption.classList.add('atlas-table-label')
  }
  for (const code of root.querySelectorAll<HTMLElement>(
    '.code-example > pre > code, pre[data-block] > code.language-python',
  )) {
    if (code.childElementCount) continue
    const label = code.closest('.code-example')?.querySelector('.code-caption > span')
    if (label) {
      const text = label.textContent || ''
      const language = /\bpython\b/i.exec(text)
      if (!language) continue
      if (!label.childElementCount) {
        const badge = document.createElement('span')
        badge.className = 'atlas-language'
        badge.textContent = language[0]
        label.replaceChildren(text.slice(0, language.index), badge, text.slice(language.index + language[0].length))
      }
    } else if (!code.classList.contains('language-python')) continue

    const source = code.textContent || ''
    const output = document.createDocumentFragment()
    let cursor = 0
    highlightTree(parser.parse(source), ink, (from, to, cls) => {
      if (from > cursor) output.append(source.slice(cursor, from))
      const token = document.createElement('span')
      token.className = cls
      token.textContent = source.slice(from, to)
      output.append(token)
      cursor = to
    })
    if (cursor < source.length) output.append(source.slice(cursor))
    code.replaceChildren(output)
  }
}
