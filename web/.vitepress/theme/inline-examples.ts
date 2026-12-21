import type {BookPage, CodeVariant} from './types'

interface Sample { language: string, title?: string, code: string, line: number, editor?: string, framework?: boolean }
type Collection = Record<string, Record<string, Sample[]>>
let catalog: Promise<Collection> | undefined

/** Keep existing code indices stable. Restored examples use the same editor
 * and language selector as the book's other source listings. */
export async function restoreInlineExamples(page: BookPage) {
  if (!page.html.includes('source-tabs') || typeof document === 'undefined') return page
  catalog ??= fetch('/vendor/inline-examples.json').then(response => {
    if (!response.ok) throw Error('示例索引暂时无法加载')
    return response.json()
  })
  let samples: Collection
  try {
    samples = await catalog
  } catch (error) {
    // A cached edition may not include the index. Keep its original text accessible.
    catalog = undefined
    console.warn(error)
    return page
  }
  const template = document.createElement('template')
  template.innerHTML = page.html
  const codeExamples = [...page.codeExamples]
  for (const box of template.content.querySelectorAll<HTMLElement>('.source-tabs[data-block]')) {
    const block = box.dataset.block!
    const list = samples[page.id]?.[block]
    if (!list?.length) continue
    const file = list[0].title || page.id.split('/').at(-1) + '.py'
    const variants = list.map(({ language, code, line, title, editor, framework }): CodeVariant => ({
      language, snippet: code, fullSource: editor || code, sourcePath: title || page.sourcePath || file,
      sourceUrl: 'https://github.com/krahets/hello-algo/blob/' + page.sourceCommit + '/docs/' + page.sourcePath + '#L' + line,
      extraction: 'inline', runnable: language === 'python' && !framework,
    }))
    const idx = String(codeExamples.length)
    codeExamples.push({id: 'inline-' + page.id + '-' + block, file, className:'', functionName:'', variants})
    const caption = document.createElement('div')
    caption.className = 'code-caption'
    caption.dataset.textIgnore = 'true'
    const label = document.createElement('span')
    label.textContent = 'Python  ·  ' + list.length + ' 种语言'
    const open = document.createElement('button')
    open.type = 'button'
    open.dataset.action = 'code'
    open.dataset.code = idx
    open.textContent = list[0].framework ? '查看框架' : '查看 / 运行'
    caption.append(label,open)
    const pre = document.createElement('pre')
    const code = document.createElement('code')
    code.textContent = list[0].code
    pre.append(code)
    box.className = 'code-example inline-example'
    box.dataset.code = idx
    box.replaceChildren(caption,pre)
  }
  return {...page, codeExamples, html: template.innerHTML}
}
