import { onBeforeUnmount, onMounted, ref } from 'vue'
import { localLearningKey } from './learning-scope'

type Point = { x: number; y: number }
const home = (): Point => ({ x: 0, y: 0 })
const limit = (value: number, low: number, high: number) =>
  Math.min(Math.max(value, Math.min(0, low)), Math.max(0, high))

/** Keep the grid slot in place so dragging never reflows the WebGL stage. */
export function useCatalogDrag() {
  const directory = ref<HTMLElement>()
  const slot = ref<HTMLElement>()
  const panel = ref<HTMLElement>()
  const folded = ref(false)
  const dragging = ref(false)
  const offset = ref(home())
  let drag: { id: number; origin: Point; start: Point } | undefined
  let observer: ResizeObserver | undefined
  let mobile: MediaQueryList
  const key = () => localLearningKey('chapter-panel:' + (mobile.matches ? 'mobile' : 'desktop'))

  function move({ x, y }: Point) {
    if (!directory.value || !slot.value || !panel.value) return
    const area = directory.value.getBoundingClientRect()
    const origin = slot.value.getBoundingClientRect()
    const card = panel.value.getBoundingClientRect()
    const heading = directory.value.querySelector('.solar-heading')!.getBoundingClientRect()
    offset.value = {
      x: limit(x, area.left + 8 - origin.left, area.right - 8 - origin.left - card.width),
      y: limit(y, heading.bottom + 6 - origin.top, area.bottom - 8 - origin.top - card.height),
    }
  }
  function save() {
    try { localStorage.setItem(key(), JSON.stringify(offset.value)) }
    catch { /* No storage permission: keep the position in memory. */ }
  }
  function restore() {
    drag = undefined
    dragging.value = false
    try {
      const p = JSON.parse(localStorage.getItem(key()) || 'null')
      move(Number.isFinite(p?.x) && Number.isFinite(p?.y) ? p : home())
    } catch { move(home()) }
  }
  function reset() {
    offset.value = home()
    save()
  }
  function begin(event: PointerEvent) {
    if (event.button !== 0 || !event.isPrimary || drag) return
    const grip = event.currentTarget as HTMLElement
    grip.setPointerCapture(event.pointerId)
    drag = {
      id: event.pointerId,
      origin: offset.value,
      start: { x: event.clientX, y: event.clientY },
    }
    dragging.value = true
  }
  function follow(event: PointerEvent) {
    if (!drag || event.pointerId !== drag.id) return
    move({
      x: drag.origin.x + event.clientX - drag.start.x,
      y: drag.origin.y + event.clientY - drag.start.y,
    })
  }
  function finish(event: PointerEvent) {
    if (!drag || event.pointerId !== drag.id) return
    if (event.type === 'pointercancel') move(drag.origin)
    drag = undefined
    dragging.value = false
    save()
  }
  function onKey(event: KeyboardEvent) {
    const step = event.shiftKey ? 64 : 16
    const p = { ...offset.value }
    switch (event.key) {
      case 'ArrowLeft': p.x -= step; break
      case 'ArrowRight': p.x += step; break
      case 'ArrowUp': p.y -= step; break
      case 'ArrowDown': p.y += step; break
      case 'Home': p.x = p.y = 0; break
      default: return
    }
    event.preventDefault()
    event.stopPropagation()
    move(p)
    save()
  }
  onMounted(() => {
    mobile = matchMedia('(max-width: 700px)')
    restore()
    mobile.addEventListener('change', restore)
    observer = new ResizeObserver(() => move(offset.value))
    for (const el of [directory.value, slot.value, panel.value]) {
      if (el) observer.observe(el)
    }
  })
  onBeforeUnmount(() => {
    observer?.disconnect()
    mobile.removeEventListener('change', restore)
  })
  return { directory, slot, panel, folded, dragging, offset, begin, follow, finish, reset, onKey }
}
