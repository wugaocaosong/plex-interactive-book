/** Normalize presentation-only markers from the book importer before pagination. */
const labels = new Map([
  ['Abstract', '本节导读'],
  ['Question', '想一想'],
  ['Tip', '小提示'],
  ['Note', '注意事项'],
  ['Quote', '拓展阅读'],
  ['Warning', '易错提醒'],
  ['Example', '示例'],
  ['Solution', '解题思路'],
])

function tutorUrl(value: string) {
  try {
    const url = new URL(value)
    return url.origin === 'https://pythontutor.com' && !url.username && !url.password &&
      url.pathname === '/render.html' && url.hash.startsWith('#code=')
  } catch {
    return false
  }
}

function tutorTrace(source: HTMLElement, href: string) {
  const box = document.createElement('div')
  box.className = 'tutor-trace'
  box.dataset.block = source.dataset.block!
  if (source.id) box.id = source.id
  const link = document.createElement('a')
  link.setAttribute('href', href)
  link.target = '_blank'
  link.rel = 'noopener noreferrer'
  link.title = '在新标签页打开 Python Tutor'
  link.textContent = '查看执行过程'
  const name = document.createElement('small')
  name.textContent = 'Python Tutor ↗'
  link.append(name)
  const copy = document.createElement('button')
  copy.type = 'button'
  copy.dataset.tutorCopy = ''
  copy.dataset.textIgnore = 'true'
  copy.textContent = '复制链接'
  copy.setAttribute('aria-live', 'polite')
  box.append(link, copy)
  return box
}

export function cleanReaderContent(html: string): string {
  if (typeof document === 'undefined' || !/pythontutor|admonition|>(?:Tip|Abstract|Question)</.test(html)) return html
  const template = document.createElement('template')
  template.innerHTML = html
  const root = template.content
  let changed = false
  for (const label of root.querySelectorAll<HTMLElement>('.admonition > .admonition-title, p[data-block]')) {
    if (label.childElementCount) continue
    const token = label.textContent?.trim() || ''
    const translation = labels.get(token)
    if (!translation) continue
    // Some imported chapters (9–11) lost their admonition wrappers. Only the
    // detached default labels followed by a paragraph are eligible here.
    if (!label.classList.contains('admonition-title')) {
      if (label.parentNode !== root || label.className ||
          !['Abstract', 'Tip', 'Question'].includes(token) ||
          !label.nextElementSibling?.matches('p[data-block]')) continue
      label.classList.add('reader-note-label')
    }
    // Preserve the text offset of annotations in the body of the same block.
    label.textContent = label.textContent!.replace(token, translation.padEnd(token.length))
    changed = true
  }
  for (const details of root.querySelectorAll<HTMLElement>('details.pythontutor[data-block]')) {
    const line = details.querySelector(':scope > p:only-of-type')
    if (details.childElementCount !== 2 || !details.querySelector(':scope > summary') ||
        !line || line.querySelector(':not(em)')) continue
    // Markdown parsed pairs of Python multiplication signs as <em> in the
    // type and heap samples. Preserve those operators inside the URL fragment.
    const href = [...line.childNodes].map(node => node.nodeName === 'EM'
      ? '*' + node.textContent + '*' : node.textContent).join('').trim()
    if (!tutorUrl(href)) continue
    details.replaceWith(tutorTrace(details, href))
    changed = true
  }
  return changed ? template.innerHTML : html
}

async function copyTutorUrl(href: string) {
  try {
    await navigator.clipboard.writeText(href)
    return true
  } catch {
    // Local viewers may not implement the async clipboard API.
    const field = document.createElement('textarea')
    field.readOnly = true
    field.value = href
    field.style.cssText = 'position:fixed;inset:0 auto auto 0;opacity:0;pointer-events:none'
    document.body.appendChild(field)
    try {
      field.select()
      return document.execCommand('copy')
    } catch {
      return false
    } finally {
      field.remove()
    }
  }
}

/** Delegation keeps the action working after a page turn or a mode switch. */
export function handleTutorCopy(event: MouseEvent): boolean {
  const copy = event.target instanceof Element
    ? event.target.closest<HTMLButtonElement>('.tutor-trace button[data-tutor-copy]')
    : null
  if (!copy) return false
  event.preventDefault()
  event.stopPropagation()
  const href = copy.parentElement?.querySelector('a')?.getAttribute('href') || ''
  if (!tutorUrl(href) || copy.dataset.copying) return true
  copy.dataset.copying = 'true'
  void copyTutorUrl(href).then(ok => {
    if (!copy.isConnected) return
    if (document.activeElement === document.body) copy.focus({ preventScroll: true })
    copy.textContent = ok ? '已复制' : '长按或右击链接'
    window.setTimeout(() => {
      copy.textContent = '复制链接'
      delete copy.dataset.copying
    }, 1800)
  })
  return true
}
