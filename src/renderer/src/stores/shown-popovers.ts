import { useDomEvent } from '../composables/use-dom-event'
import { shallowRef } from 'vue'

/** Native Popover aller Komponenten, auch ohne Menü. beforetoggle erfasst sogar Öffnen und Schließen
 * im selben Bild, für die der Browser nur ein gemeinsames toggle schickt. */
export function shownPopovers() {
  const visible = shallowRef(false)
  function follow() {
    const refresh = () => {
      visible.value = Array.from(document.querySelectorAll('[popover]')).some((panel) => panel.matches(':popover-open'))
    }
    const before = (event: Event) => {
      if (!(event.target instanceof HTMLElement && event.target.hasAttribute('popover'))) return
      if ((event as ToggleEvent).newState === 'open') visible.value = true
      queueMicrotask(refresh)
    }
    useDomEvent('document', 'beforetoggle', before, { capture: true })
    useDomEvent('document', 'toggle', refresh, { capture: true })
    refresh()
    return () => {
      visible.value = false
    }
  }
  return { visible, follow }
}
