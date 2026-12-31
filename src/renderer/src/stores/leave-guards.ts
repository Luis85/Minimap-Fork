import { defineStore } from 'pinia'
import { onScopeDispose } from 'vue'
import { inScope, type PaneId, type PaneScope } from '../../../shared/pane'
import type { LeaveDecision } from '../explorer/edit-guard'
import type { View } from '../frame/view-history'
import { leavePanes } from '../frame/view-transitions'
import { useEditingStore } from './editing'

type Guard = (signal?: AbortSignal) => Promise<boolean>

/**
 * Wer den Hauptbereich verlassen darf: Dateien mit Änderungen fragen, eine
 * Canvas fragt über ihren Wächter. Aus dem Terminals-Store gezogen (user-interface/02);
 * gefragt werden sie nur von `navigate` (`stores/view.ts`, user-interface/10).
 * Beides hängt je Feld an seiner ID (app-rahmen/46).
 */
export const useLeaveGuardsStore = defineStore('leaveGuards', () => {
  const editing = useEditingStore()
  // Seiten ohne Feld, etwa der Workflow-Editor, haben keinen PaneId.
  type PageGuard = (next: View) => Promise<boolean> | undefined
  /** Je Wächter, ob er gerade etwas zu schützen hat. */
  const pageGuards = new Map<PageGuard, () => boolean>()
  /** `protects`: ob es gerade etwas zu schützen gibt; ein Wächter darf auch ohne angemeldet bleiben. */
  function guardPage(guard: PageGuard, protects: () => boolean) {
    pageGuards.set(guard, protects)
    return () => pageGuards.delete(guard)
  }
  /** Könnte ein Wechsel der Seite gerade fragen oder sichern, ohne ihn auszulösen? */
  const pageGuarded = (): boolean => [...pageGuards.values()].some((protects) => protects())
  function confirmPage(next: View) {
    let result: Promise<boolean> | undefined
    for (const guard of pageGuards.keys()) {
      result = result ? result.then((allowed) => allowed && (guard(next) ?? true)) : guard(next)
    }
    return result
  }

  /**
   * Ein Feld mit einer Canvas mit ungeschriebenen Änderungen fragt, bevor ihre Ansicht verschwindet. `true`:
   * weiter. Gefragt wird, wenn ein Weg das Feld schließt (`navigate` in `stores/view.ts`).
   */
  const leaveGuards = new Map<PaneId, Guard>()
  /** Ob die Ansicht mit Wächter gerade Ungespeichertes hat, ohne zu fragen; etwa für die Rückfrage beim Löschen. */
  const preparations = new Map<PaneId, () => Promise<LeaveDecision | undefined>>()
  const unsavedChecks = new Map<PaneId, () => boolean>()
  function registerLeaveGuard(
    pane: PaneId,
    guard: Guard,
    unsaved?: () => boolean,
    prepare?: () => Promise<LeaveDecision | undefined>
  ): void {
    leaveGuards.set(pane, guard)
    if (prepare) preparations.set(pane, prepare)
    else preparations.delete(pane)
    if (unsaved) unsavedChecks.set(pane, unsaved)
    else unsavedChecks.delete(pane)
  }
  function unregisterLeaveGuard(pane: PaneId, guard: Guard): void {
    if (leaveGuards.get(pane) !== guard) return
    leaveGuards.delete(pane)
    preparations.delete(pane)
    unsavedChecks.delete(pane)
  }
  /** Eine Ansicht mit Wächter, etwa eine Canvas, hat in diesem Feld Ungespeichertes. */
  function hasGuardedUnsaved(pane: PaneId): boolean {
    return unsavedChecks.get(pane)?.() ?? false
  }
  async function mayLeave(panes: PaneScope, signal?: AbortSignal): Promise<boolean> {
    for (const pane of inScope(leaveGuards.keys(), panes))
      if (!((await leaveGuards.get(pane)?.(signal)) ?? true)) return false
    return true
  }
  /** Eine Ansicht mit Wächter, die nicht sagt, ob sie Ungespeichertes hat, wird gefragt. */
  const mayBeUnsaved = (pane: PaneId): boolean => leaveGuards.has(pane) && (unsavedChecks.get(pane)?.() ?? true)
  // Auch Fenster schließen und App beenden fragen die Canvas, nicht nur die Wege im Hauptbereich.
  editing.addLeaveCheck(
    (_revoke, _acknowledge, _reloads, signal) => mayLeave('all', signal),
    () => [...leaveGuards.keys()].some(mayBeUnsaved)
  )
  /** Ob in einem der Felder Ungespeichertes steht: eine Datei mit Änderungen oder eine Canvas. Dann fragt `confirm`. */
  function hasUnsaved(panes: readonly PaneId[]): boolean {
    if (!panes.length) return false
    return editing.hasUnsaved(panes) || panes.some(mayBeUnsaved)
  }

  /**
   * Die Felder `panes` gehen, etwa bei Zurück und Vor (app-rahmen/44): erst jede
   * Canvas, dann jede Datei mit Änderungen, einzeln. `false`: „Abbrechen“.
   * Verwerfen gilt erst, wenn der Weg nach der letzten Prüfung auch wirklich gelingt.
   */
  function confirm(
    panes: PaneScope,
    goes?: () => boolean,
    proceed?: () => Promise<false | readonly PaneId[]>
  ): Promise<boolean> {
    return leavePanes(async (signal) => {
      if (!(await mayLeave(panes, signal))) return false
      if (!(await editing.confirmLeave(panes, goes && { goes }))) return false
      return proceed ? proceed() : panes
    })
  }

  /** Bereitet alle Abgänge vor. Die Canvas meldet eine eigene Entscheidung an. */
  async function prepare(
    panes: readonly PaneId[],
    current: () => boolean,
    signal?: AbortSignal
  ): Promise<LeaveDecision[] | undefined> {
    const decisions: LeaveDecision[] = []
    for (const pane of panes) {
      if (!current()) return undefined
      const guard = leaveGuards.get(pane)
      if (!guard || unsavedChecks.get(pane)?.() === false) continue
      const prepareCanvas = preparations.get(pane)
      const decision = prepareCanvas ? await prepareCanvas() : (await guard(signal)) ? {} : undefined
      if (!decision || leaveGuards.get(pane) !== guard) return undefined
      decisions.push(decision)
    }
    const files = await editing.prepareLeave(panes, current)
    return files && [...decisions, ...files]
  }

  return {
    guardPage,
    confirmPage,
    pageGuarded,
    hasUnsaved,
    confirm,
    prepare,
    registerLeaveGuard,
    unregisterLeaveGuard,
    hasGuardedUnsaved
  }
})

/** Der Wächter gehört zur angezeigten Ansicht, auch wenn dasselbe Feld später erneut erscheint. */
export function usePaneLeaveGuard(pane: PaneId, guard: Guard, unsaved: () => boolean) {
  const guards = useLeaveGuardsStore()
  guards.registerLeaveGuard(pane, guard, unsaved)
  onScopeDispose(() => guards.unregisterLeaveGuard(pane, guard))
}

/** Nur die Prüfungen beim Seitenwechsel. An- und Abmelden gehört den jeweiligen Ansichten. */
export function useNavigationGuards() {
  const guards = useLeaveGuardsStore()
  return {
    hasUnsaved: guards.hasUnsaved,
    confirm: guards.confirm,
    prepare: guards.prepare,
    confirmPage: guards.confirmPage,
    pageGuarded: guards.pageGuarded
  }
}
