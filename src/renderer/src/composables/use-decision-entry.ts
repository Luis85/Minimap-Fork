/**
 * Die Wege zur Seite „Entscheidungen“ ohne Klick in die Liste (agent-driven-interactions/07, bedienung.md):
 *
 * - „Gehe zu → Nächste Entscheidung“ (`next-decision`) öffnet reihum die nächste ausstehende Entscheidung. Bei
 *   einem Textfeld im Fokus (`inTextField`: im Terminal, in jedem Feld, auch leer) und während einer
 *   Eingabekomposition nimmt es die Taste nicht.
 * - Eine neu eintreffende Entscheidung der aktiven Terminal-Session öffnet die Seite selbst, wenn niemand schreibt,
 *   markiert oder einen Dialog offen hat (`opensOnArrival`). Sie stiehlt dabei keinen Fokus: Der Fokus bleibt,
 *   wo er war; ging sein Element mit der Session weg, liegt er danach auf keinem Element. Das Betriebssystem
 *   erfährt nichts. Sonst ändert sich nur der Zähler.
 *
 * Im Bereich der Erweiterung gerufen (Fabrik ihres Befehls in `plugins/interactions`): Die Hörer enden mit ihr.
 */
import { onScopeDispose } from 'vue'
import type { SessionId } from '../../../shared/brands'
import type { FrameItem } from '../../../shared/interactions/frame'
import { nextPending, opensOnArrival, type ArrivalContext } from '../interactions/decision-list'
import { useInteractionsStore } from '../stores/interactions'
import { useOverlaysStore } from '../stores/overlays'
import { useSessionsStore } from '../stores/sessions'
import { useViewStore } from '../stores/view'
import { useSidebarActions } from './use-sidebar-actions'

/** Felder, in die man nicht schreibt, auch wenn sie `input` sind. */
const NOT_TYPED = ['button', 'checkbox', 'radio', 'submit', 'reset', 'range', 'color', 'file', 'image']

/**
 * Ist eine Texteingabe im Gang (für das Eintreffen einer Frage)? Im Terminal immer (xterm nimmt jede Taste), in einem
 * Feld oder einem bearbeitbaren Element, sobald dort Text steht. Ein leeres Feld (etwa der leere Composer einer
 * Session) hält das Öffnen nicht auf; das Kürzel prüft strenger (`inTextField`).
 */
export function typingIn(element: Element | null): boolean {
  if (!inTextField(element)) return false
  if (element.classList.contains('xterm-helper-textarea')) return true
  if (element.isContentEditable) return (element.textContent ?? '') !== ''
  return (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) && element.value !== ''
}

/**
 * Liegt der Fokus in einem Textfeld, auch einem leeren, oder im Terminal? Dann nimmt das Kürzel die Taste nicht
 * (Q60, bedienung.md „Keine Übernahme von Tastendrücken aus Textfeldern“).
 */
export function inTextField(element: Element | null): element is HTMLElement {
  if (!(element instanceof HTMLElement)) return false
  if (element.isContentEditable || element instanceof HTMLTextAreaElement) return true
  return element instanceof HTMLInputElement && !NOT_TYPED.includes(element.type)
}

/** Ob Text markiert ist (nicht nur ein Cursor). */
const selecting = (): boolean => (document.getSelection()?.toString() ?? '') !== ''

export function useDecisionEntry() {
  const store = useInteractionsStore()
  const view = useViewStore()
  const overlays = useOverlaysStore()
  const sessions = useSessionsStore()
  const actions = useSidebarActions()
  let composing = false
  const startComposing = () => (composing = true)
  const endComposing = () => (composing = false)
  // Ohne Fenster (Tests der Erweiterungen in Node) gibt es keine Komposition zu verfolgen.
  const target = typeof window === 'undefined' ? undefined : window
  target?.addEventListener('compositionstart', startComposing, true)
  target?.addEventListener('compositionend', endComposing, true)

  /** Die Session im aktiven Feld, wie das Kürzel und das Eintreffen sie sehen. */
  function activeSession(): SessionId | undefined {
    const content = view.active?.content
    return content?.kind === 'session' ? content.id : undefined
  }

  function context(): ArrivalContext {
    const active = activeSession()
    return {
      activeSession: active,
      // Eine native Session zeigt die Frage im Gespräch; die Seite bleibt zu (native-agent-sessions/47).
      inChat: sessions.sessions?.some((one) => one.id === active && one.kind === 'native') ?? false,
      typing: typingIn(document.activeElement),
      composing,
      selecting: selecting(),
      dialog: overlays.covered
    }
  }

  /** Die nächste ausstehende Entscheidung; nicht beim Schreiben und nicht während einer Komposition. */
  function next(): void {
    if (composing || inTextField(document.activeElement)) return
    const shown = view.page === 'decisions' ? store.chosen : undefined
    const target = nextPending(store.items, shown)
    if (!target) return
    store.choose(target.interactionId)
    if (view.page !== 'decisions') void actions.openPage('decisions')
  }

  /** Öffnet die Seite für eine neue Frage, ohne den Fokus zu bewegen. */
  async function openQuietly(item: FrameItem): Promise<void> {
    const before = document.activeElement
    store.choose(item.interactionId)
    if (!(await actions.openPage('decisions'))) return
    // Die Seite bekommt beim Erscheinen sonst ihre Überschrift als Fokus (`MainPages.vue`): erst danach zurück.
    setTimeout(() => {
      const now = document.activeElement
      if (now === before || !(now instanceof HTMLElement) || !now.closest('.decisions')) return
      if (before instanceof HTMLElement && before.isConnected && before !== document.body)
        before.focus({ preventScroll: true })
      else now.blur()
    }, 0)
  }

  const stop = store.onArrival((arrived) => {
    // Auf der Seite selbst bleibt die gezeigte Frage; die neue steht nur in der Liste.
    if (view.page === 'decisions') return
    const quiet = context()
    const item = arrived.find((one) => opensOnArrival(one, quiet))
    if (item) void openQuietly(item)
  })

  onScopeDispose(() => {
    stop()
    target?.removeEventListener('compositionstart', startComposing, true)
    target?.removeEventListener('compositionend', endComposing, true)
  })

  return { next }
}
