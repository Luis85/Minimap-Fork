import { defineStore } from 'pinia'
import { inScope, type PaneId, type PaneScope } from '../../../shared/pane'
import type { LeaveDecision } from '../frame/view-contract'
import type { View } from '../frame/view-history'
import { reportError } from '../errors/report-error'
import { m } from '../composables/use-i18n'
import { createViewLeaving } from '../frame/leaving'
import type { Frame } from '../frame/main-view'
import { useEditingStore } from './editing'
import { NOTICE_TTL, useNoticesStore } from './notices'
import { usePluginRegisterStore } from './plugin-register'

/**
 * Wer den Hauptbereich verlassen darf: Dateien mit Änderungen fragen, eine
 * Canvas fragt über ihren Wächter. Aus dem Terminals-Store gezogen (user-interface/02);
 * gefragt werden sie nur von `navigate` (`stores/view.ts`, user-interface/10).
 * Beides hängt je Feld an seiner ID (app-rahmen/46).
 *
 * Eine Ansicht aus dem Register mit `leave` antwortet selbst (`views`, oberflaechen-architektur/23): Für das Feld ihres
 * Inhalts gelten die Wächter hier nicht, sonst fragte er doppelt. Seitenwächter und `addLeaveCheck` nennen keinen
 * Besitzer; ein Bereich meldet sie ab, sobald seine Ansicht `leave` hat.
 */
export const useLeaveGuardsStore = defineStore('leaveGuards', () => {
  const editing = useEditingStore()
  const register = usePluginRegisterStore()
  /** Der Stand des Hauptbereichs, von `stores/view.ts` angemeldet; ohne ihn hält das Fenster keinen Inhalt. */
  let frameNow: (() => Frame) | undefined
  const views = createViewLeaving({
    register: () => register.views,
    frame: () => frameNow?.(),
    fail(error, stays, view) {
      reportError(`Ansicht verlassen: ${view?.type ?? ''}`, error)
      if (!stays) return
      const text = m().tabs.leaveFailed(view?.spec.title(m()))
      useNoticesStore().show({ kind: 'window', tone: 'error', text, ttl: NOTICE_TTL.window })
    }
  })
  editing.connectViews(views)
  /** Die Felder, nach denen die Wächter hier gefragt werden. */
  function guarded(panes: Iterable<PaneId>): PaneId[] {
    const answered = views.answered()
    return [...panes].filter((pane) => !answered.has(pane))
  }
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
  const leaveGuards = new Map<PaneId, () => Promise<boolean>>()
  /** Ob die Ansicht mit Wächter gerade Ungespeichertes hat, ohne zu fragen; etwa für die Rückfrage beim Löschen. */
  const preparations = new Map<PaneId, () => Promise<LeaveDecision | undefined>>()
  const unsavedChecks = new Map<PaneId, () => boolean>()
  function registerLeaveGuard(
    pane: PaneId,
    guard: () => Promise<boolean>,
    unsaved?: () => boolean,
    prepare?: () => Promise<LeaveDecision | undefined>
  ): void {
    leaveGuards.set(pane, guard)
    if (prepare) preparations.set(pane, prepare)
    else preparations.delete(pane)
    if (unsaved) unsavedChecks.set(pane, unsaved)
    else unsavedChecks.delete(pane)
  }
  function unregisterLeaveGuard(pane: PaneId, guard: () => Promise<boolean>): void {
    if (leaveGuards.get(pane) !== guard) return
    leaveGuards.delete(pane)
    preparations.delete(pane)
    unsavedChecks.delete(pane)
  }
  /** Eine Ansicht mit Wächter, etwa eine Canvas, hat in diesem Feld Ungespeichertes. */
  function hasGuardedUnsaved(pane: PaneId): boolean {
    return (unsavedChecks.get(pane)?.() ?? false) || views.unsavedIn(pane)
  }
  async function mayLeave(panes: PaneScope): Promise<boolean> {
    for (const pane of guarded(inScope(leaveGuards.keys(), panes)))
      if (!((await leaveGuards.get(pane)?.()) ?? true)) return false
    return true
  }
  // Auch Fenster schließen und App beenden fragen die Canvas, nicht nur die Wege im Hauptbereich.
  editing.addLeaveCheck(() => mayLeave('all'))
  /** Ob in einem der Felder Ungespeichertes steht: eine Datei mit Änderungen oder eine Canvas. Dann fragt `confirm`. */
  function hasUnsaved(panes: readonly PaneId[]): boolean {
    const asked = guarded(panes)
    if (!asked.length) return false
    // Eine Ansicht mit Wächter, die nicht sagt, ob sie Ungespeichertes hat, wird gefragt.
    return (
      editing.hasUnsaved(asked) || asked.some((pane) => leaveGuards.has(pane) && (unsavedChecks.get(pane)?.() ?? true))
    )
  }

  /**
   * Die Felder `panes` gehen, etwa bei Zurück und Vor (app-rahmen/44): erst jede
   * Canvas, dann jede Datei mit Änderungen, einzeln. `false`: „Abbrechen“.
   */
  async function confirm(panes: PaneScope): Promise<boolean> {
    return (await mayLeave(panes)) && (await editing.confirmLeave(panes === 'all' ? panes : guarded(panes)))
  }

  /** Wie `confirm`, nur wirken die Antworten zu den Dateien erst, wenn der Aufrufer sie ausführt. */
  async function decide(panes: readonly PaneId[]): Promise<LeaveDecision[] | undefined> {
    return (await mayLeave(panes)) ? editing.askLeave(guarded(panes)) : undefined
  }

  /** Bereitet alle Abgänge vor. Die Canvas meldet eine eigene Entscheidung an. */
  async function prepare(panes: readonly PaneId[], current: () => boolean): Promise<LeaveDecision[] | undefined> {
    const decisions: LeaveDecision[] = []
    const asked = guarded(panes)
    for (const pane of asked) {
      if (!current()) return undefined
      const guard = leaveGuards.get(pane)
      if (!guard || unsavedChecks.get(pane)?.() === false) continue
      const prepareCanvas = preparations.get(pane)
      const decision = prepareCanvas ? await prepareCanvas() : (await guard()) ? {} : undefined
      if (!decision || leaveGuards.get(pane) !== guard) return undefined
      decisions.push(decision)
    }
    const files = await editing.prepareLeave(asked, current)
    return files && [...decisions, ...files]
  }

  return {
    guardPage,
    confirmPage,
    pageGuarded,
    hasUnsaved,
    confirm,
    decide,
    prepare,
    views,
    /** Meldet den Hauptbereich an: Ohne ihn kennte dieser Store seine Tabs nicht, denn `view` importiert ihn. */
    connectFrame(read: () => Frame): void {
      frameNow = read
    },
    registerLeaveGuard,
    unregisterLeaveGuard,
    hasGuardedUnsaved
  }
})

/** Nur die Prüfungen beim Seitenwechsel. An- und Abmelden gehört den jeweiligen Ansichten. */
export function useNavigationGuards() {
  const guards = useLeaveGuardsStore()
  return {
    hasUnsaved: guards.hasUnsaved,
    confirm: guards.confirm,
    decide: guards.decide,
    prepare: guards.prepare,
    views: guards.views,
    confirmPage: guards.confirmPage,
    pageGuarded: guards.pageGuarded
  }
}
