import { effectScope } from 'vue'
import { useDomEvent } from './use-dom-event'

/** Eine Sekunde am Stück im Vordergrund. Ein verdeckter Eintrag bleibt ungelesen. */
export function observeInboxMessages(
  box: HTMLElement,
  messages: HTMLElement[],
  read: (id: string) => void
): () => void {
  if (typeof IntersectionObserver === 'undefined') return () => {}
  const visible = new Set<HTMLElement>()
  const timers = new Map<HTMLElement, ReturnType<typeof setTimeout>>()
  function clear(item: HTMLElement) {
    clearTimeout(timers.get(item))
    timers.delete(item)
  }
  function eligible(item: HTMLElement) {
    if (!document.hasFocus() || document.visibilityState !== 'visible' || !item.isConnected || !box.clientHeight)
      return false
    const rect = item.getBoundingClientRect()
    const bounds = box.getBoundingClientRect()
    const top = Math.max(rect.top, bounds.top)
    const bottom = Math.min(rect.bottom, bounds.bottom)
    if (bottom - top < Math.min(rect.height, box.clientHeight) * 0.25) return false
    return item.contains(document.elementFromPoint((rect.left + rect.right) / 2, (top + bottom) / 2))
  }
  function check(item: HTMLElement) {
    if (!eligible(item)) {
      clear(item)
      return
    }
    if (timers.has(item)) return
    timers.set(
      item,
      setTimeout(() => {
        const id = item.dataset['inboxMessage']
        if (id && eligible(item)) read(id)
        else clear(item)
      }, 1000)
    )
  }
  const refresh = () => visible.forEach(check)
  const reset = () => visible.forEach(clear)
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const item = entry.target
        if (!(item instanceof HTMLElement)) continue
        if (entry.isIntersecting) {
          visible.add(item)
          check(item)
        } else {
          visible.delete(item)
          clear(item)
        }
      }
    },
    { root: box, threshold: [0, 0.25, 1] }
  )
  messages.forEach((el) => observer.observe(el))
  const scope = effectScope()
  scope.run(() => {
    useDomEvent('window', 'focus', refresh)
    useDomEvent('window', 'blur', reset)
    useDomEvent('document', 'visibilitychange', refresh)
  })
  box.addEventListener('scroll', refresh, { passive: true })
  return () => {
    observer.disconnect()
    reset()
    scope.stop()
    box.removeEventListener('scroll', refresh)
  }
}
