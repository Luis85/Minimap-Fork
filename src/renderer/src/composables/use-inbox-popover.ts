import { useDomEvent } from './use-dom-event'
import { computed, effectScope, type EffectScope, onUnmounted, nextTick, useId, useTemplateRef } from 'vue'
import { placeWithoutAnchor } from '../terminal/anchor-placement'

/** Eine Auswahl schwebt in der obersten Ebene. Der Dialog behält seine Größe. */
export function useInboxPopover(
  area: 'top' | 'top span-left' | 'bottom span-left',
  matchWidth?: () => boolean | undefined
) {
  const id = useId()
  const anchor = '--inbox-' + id.replace(/[^a-zA-Z0-9_-]/g, '')
  const triggerStyle = 'anchor-name: ' + anchor
  const panelStyle = computed(() =>
    [
      'position-anchor: ' + anchor,
      'position-area: ' + area,
      'position-try-fallbacks: flip-block',
      'position-try-order: most-height',
      matchWidth?.() ? 'width: anchor-size(width)' : ''
    ].join(';')
  )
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
  function place() {
    placeWithoutAnchor(panel.value, trigger.value, {
      align: area === 'top' ? 'start' : 'end',
      side: area === 'bottom span-left' ? 'bottom' : 'top',
      matchWidth: matchWidth?.() ?? false
    })
  }
  let tracking: EffectScope | undefined
  function stopTracking() {
    tracking?.stop()
    tracking = undefined
  }
  function follow(event: Event) {
    if (event.target instanceof Node && panel.value?.contains(event.target)) return
    place()
  }
  onUnmounted(stopTracking)
  async function opened(event: ToggleEvent) {
    stopTracking()
    if (event.newState !== 'open') return
    await nextTick()
    place()
    if (panel.value?.classList.contains('anchor-fallback')) {
      tracking = effectScope()
      tracking.run(() => {
        useDomEvent('window', 'resize', place)
        useDomEvent('document', 'scroll', follow, { capture: true })
      })
    }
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
  return { id, triggerStyle, panelStyle, panel, trigger, close, escape, move, opened }
}
