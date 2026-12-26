import { inject, onScopeDispose, provide, type InjectionKey } from 'vue'
import type { PaneId } from '../../../shared/pane'
import { handlesEscape } from '../preview/escape'
import { useViewOpenStore } from '../stores/view-open'
import { useWindowKey } from './use-window-key'

/** Tippt der Nutzer gerade, etwa die Commit-Nachricht in der Git-Leiste? Dann gehört Esc dem Feld. */
function typing(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
}

/**
 * Esc schließt das Overlay, das dieses Feld zeigt (`showOverlay`), und holt die
 * Anordnung darunter zurück, auch wenn der Fokus noch in der Git-Leiste steht.
 * Was darüber liegt, etwa ein Menü oder ein Dialog, nimmt Esc vorher (`useWindowKey`).
 */
export function useOverlayEscape(pane: () => PaneId): void {
  const mainViewOpen = useViewOpenStore()
  useWindowKey((event) => {
    if (!handlesEscape(event, true) || typing(event.target)) return
    if (mainViewOpen.closeOverlay(pane())) event.preventDefault()
  })
}

/** Wer eine Ansicht aufnimmt, fragt bei Esc, was hier angemeldet ist, vor der eigenen. */
const outerEscapes: InjectionKey<Set<() => boolean>> = Symbol('view-escapes')

/**
 * Esc am Fenster für `ViewHost.vue` (oberflaechen-architektur/22): Darf der Platz die Taste nehmen (`takesKey`), fragt
 * `askView` die Ansicht. Verbraucht sie die Taste (`true`), bekommt der Rahmen sie nicht mehr; sonst entscheidet er wie
 * ohne sie. Auch ein Platz, der erst nach dem Rahmen entsteht, kommt vor ihm dran (`first`).
 *
 * Nimmt eine Ansicht eine andere auf, hört nur der äußerste Platz am Fenster und fragt die inneren zuerst: Eine später
 * geladene innere Ansicht käme mit einem eigenen Zuhörer erst nach der äußeren dran.
 */
export function useViewEscape(takesKey: () => boolean, askView: () => boolean): void {
  const nested = new Set<() => boolean>()
  const escape = (): boolean => takesKey() && ([...nested].some((inner) => inner()) || askView())
  const outer = inject(outerEscapes, undefined)
  provide(outerEscapes, nested)
  if (outer) {
    outer.add(escape)
    onScopeDispose(() => outer.delete(escape))
    return
  }
  useWindowKey(
    (event) => {
      if (handlesEscape(event, true) && escape()) event.preventDefault()
    },
    { first: true }
  )
}
