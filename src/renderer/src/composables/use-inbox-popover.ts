import { nextTick, useId, useTemplateRef } from 'vue'
import { placeWithoutAnchor } from '../terminal/anchor-placement'

/** Eine Auswahl schwebt in der obersten Ebene. Der Dialog behält seine Größe. */
export function useInboxPopover() {
  const id = useId()
  const anchor = '--inbox-' + id.replace(/[^a-zA-Z0-9_-]/g, '')
  const trigger = useTemplateRef<HTMLButtonElement>('trigger')
  const panel = useTemplateRef<HTMLElement>('panel')
  function close() {
    panel.value?.hidePopover?.()
    trigger.value?.focus({ preventScroll: true })
  }
  function escape(event: KeyboardEvent) {
    if (!panel.value?.matches(':popover-open')) return
    event.stopPropagation()
    event.preventDefault()
    close()
  }
  async function opened(event: ToggleEvent) {
    if (event.newState !== 'open') return
    placeWithoutAnchor(panel.value, trigger.value, { align: 'start' })
    await nextTick()
    panel.value?.querySelector<HTMLElement>('input,button:not(:disabled)')?.focus({ preventScroll: true })
  }
  function move(event: KeyboardEvent) {
    const options = Array.from(panel.value?.querySelectorAll<HTMLElement>('input,button:not(:disabled)') ?? [])
    const index = options.findIndex((option) => option === event.target)
    const next = event.key === 'ArrowDown' ? 1 : -1
    event.stopPropagation()
    event.preventDefault()
    options[(index + next + options.length) % options.length]?.focus()
  }
  return { id, anchor, panel, trigger, close, escape, move, opened }
}
