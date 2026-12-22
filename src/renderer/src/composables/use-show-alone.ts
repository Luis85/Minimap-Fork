import { nextTick } from 'vue'
import type { Session } from '../../../shared/session'
import { activePaneElement } from '../frame/pane-element'
import { useDrawerStore } from '../stores/drawer'
import { useRecentItemsStore } from '../stores/recent-items'
import { isReadOnly, useTerminalsStore } from '../stores/terminals'
import { useViewStore } from '../stores/view'

/** Eine Session allein im losen Tab oder in einem neuen (app-rahmen/92) und der Fokus danach, aus der Übersicht oder der Seitenleiste. */
export function useShowAlone() {
  const mainView = useViewStore()
  const drawer = useDrawerStore()
  const terminals = useTerminalsStore()
  const recent = useRecentItemsStore()

  async function focus(): Promise<void> {
    const wasOpen = drawer.visible
    drawer.close({ focusWorkspace: true })
    if (wasOpen) return
    await nextTick()
    const pane = activePaneElement(mainView.activePane)
    if (pane?.contains(document.activeElement)) return
    const target = activePaneElement(mainView.activePane, true) ?? pane
    target?.focus({ preventScroll: true })
  }

  async function openSession(session: Session, provisional = false): Promise<void> {
    // Zählt als zuletzt verwendet (suche/05), auch wenn die Session schon woanders steht.
    recent.note('session', session.id)
    const stillWanted = terminals.newFocusIntent()
    const reading = !provisional && isReadOnly(session)
    if (
      !provisional &&
      !reading &&
      !terminals.openIds.includes(session.id) &&
      (await terminals.showElsewhere(session.id, stillWanted)) !== 'unavailable'
    )
      return
    if (!stillWanted()) return
    if (await mainView.showAlone({ kind: 'session', id: session.id, reading })) await focus()
  }

  /**
   * Mod+Klick, Mittelklick und „In neuem Tab öffnen“ (app-rahmen/92, Entscheidung 5): ein fester Tab mit der
   * Session; steht sie schon in einem Tab, kommt dieser nach vorn.
   */
  async function openSessionInNewTab(session: Session): Promise<void> {
    recent.note('session', session.id)
    const content = { kind: 'session', id: session.id, reading: isReadOnly(session) } as const
    if (await mainView.openInNewTab({ content })) await focus()
  }

  /** Ebenso ein Terminal. */
  async function openShellInNewTab(shell: string): Promise<void> {
    if (await mainView.openInNewTab({ content: { kind: 'shell', shell } })) await focus()
  }

  return { openSession, openSessionInNewTab, openShellInNewTab, focus }
}
