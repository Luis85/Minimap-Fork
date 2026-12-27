import { defineStore } from 'pinia'
import { computed } from 'vue'
import { inScope, type PaneId, type PaneScope } from '../../../shared/pane'
import type { View } from '../frame/view-history'
import { reportError } from '../errors/report-error'
import { m } from '../composables/use-i18n'
import { answersTo, unsavedOf, type UnsavedHere, type UnsavedState } from '../frame/leave-answers'
import { createViewLeaving, type GuardDecision } from '../frame/leaving'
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
  const pageGuards = new Map<PageGuard, UnsavedHere>()
  /** `protects`: ob es gerade etwas zu schützen gibt; ein Wächter darf auch ohne angemeldet bleiben. */
  function guardPage(guard: PageGuard, protects: UnsavedHere) {
    pageGuards.set(guard, protects)
    return () => pageGuards.delete(guard)
  }
  /** Was die Seiten gerade zu schützen haben, ohne zu fragen. */
  const pageUnsaved = (): UnsavedState => [...pageGuards].flatMap(([guard, protects]) => unsavedOf(guard, protects))
  /** Könnte ein Wechsel der Seite gerade fragen oder sichern, ohne ihn auszulösen? */
  const pageGuarded = (): boolean => pageUnsaved().length > 0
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
  type LeaveGuard = () => Promise<boolean>
  const leaveGuards = new Map<PaneId, LeaveGuard>()
  /** Ob die Ansicht mit Wächter gerade Ungespeichertes hat, ohne zu fragen; etwa für die Rückfrage beim Löschen. */
  const preparations = new Map<PaneId, () => Promise<GuardDecision | undefined>>()
  const unsavedChecks = new Map<PaneId, UnsavedHere>()
  function registerLeaveGuard(
    pane: PaneId,
    guard: () => Promise<boolean>,
    unsaved?: UnsavedHere,
    prepare?: () => Promise<GuardDecision | undefined>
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
    return !!unsavedChecks.get(pane)?.() || views.unsavedIn(pane)
  }
  /**
   * Fragt die Wächter der Felder, einen nach dem anderen; je Antwort der Stand dieses Wächters, auch wenn sein Feld
   * inzwischen einen anderen hat. `undefined`: Einer sagt Nein.
   */
  async function mayLeave(panes: PaneScope): Promise<GuardDecision[] | undefined> {
    const answers: GuardDecision[] = []
    for (const pane of guarded(inScope(leaveGuards.keys(), panes))) {
      const guard = leaveGuards.get(pane)
      if (!guard) continue
      const here = unsavedChecks.get(pane)
      if (!(await guard())) return undefined
      answers.push({ of: unsavedOf(guard, here) })
    }
    return answers
  }
  /** Eine Ansicht mit Wächter, die nicht sagt, ob sie Ungespeichertes hat, wird gefragt. */
  const mayBeUnsaved = (pane: PaneId): boolean => leaveGuards.has(pane) && !!(unsavedChecks.get(pane)?.() ?? true)
  // Auch Fenster schließen und App beenden fragen die Canvas, nicht nur die Wege im Hauptbereich.
  editing.addLeaveCheck(
    () => mayLeave('all'),
    () => guarded(leaveGuards.keys()).some(mayBeUnsaved),
    () => unsavedGuards(guarded(leaveGuards.keys()))
  )
  /** Die Wächter der Felder mit Ungespeichertem. Eine Ansicht, die nicht sagt, ob sie welches hat, wird gefragt. */
  function unsavedGuards(panes: readonly PaneId[]): UnsavedState {
    const own = panes.filter((pane) => leaveGuards.has(pane))
    return own.flatMap((pane) => unsavedOf(leaveGuards.get(pane), unsavedChecks.get(pane)))
  }
  /** Was in den Feldern ungespeichert ist, Dateien und Ansichten mit Wächter: Wer nachrechnet, sieht, was dazukam. */
  function unsaved(panes: PaneScope): UnsavedState {
    const asked = guarded(inScope(leaveGuards.keys(), panes))
    return [...editing.unsaved(panes, views.answered()), ...unsavedGuards(asked)]
  }
  /** Ob in einem der Felder Ungespeichertes steht: eine Datei mit Änderungen oder eine Canvas. Dann fragt `confirm`. */
  const hasUnsaved = (panes: readonly PaneId[]): boolean => panes.length > 0 && unsaved(panes).length > 0

  /**
   * Die Felder `panes` gehen, etwa bei Zurück und Vor (app-rahmen/44): erst jede
   * Canvas, dann jede Datei mit Änderungen, einzeln. `false`: „Abbrechen“, oder die Antworten decken nicht mehr, was
   * der Weg nach dem Sichern verlässt (`leavingNow`; `undefined`: Er gilt nicht mehr).
   */
  async function confirm(panes: PaneScope, leavingNow: () => PaneScope | undefined = () => panes): Promise<boolean> {
    const answers = await mayLeave(panes)
    if (!answers) return false
    return editing.confirmLeave(panes === 'all' ? panes : guarded(panes), undefined, answers, () => {
      const now = leavingNow()
      return now && unsaved(now)
    })
  }

  /** Wie `confirm`, nur wirken die Antworten zu den Dateien erst, wenn der Aufrufer sie ausführt; `onAsk` vor ihrer Frage. */
  async function decide(panes: readonly PaneId[], onAsk?: () => void): Promise<GuardDecision[] | undefined> {
    const answers = await mayLeave(panes)
    const files = answers && (await editing.askLeave(guarded(panes), { ...(onAsk && { onAsk }) }))
    return files && [...answers, ...files]
  }

  /** Fragt den Wächter eines Felds; `undefined`: Es bleibt, oder das Feld hat inzwischen einen anderen. */
  async function askGuard(pane: PaneId, guard: LeaveGuard, onAsk?: () => void): Promise<GuardDecision | undefined> {
    const [prepareCanvas, here] = [preparations.get(pane), unsavedChecks.get(pane)]
    if (prepareCanvas) onAsk?.()
    const decision = prepareCanvas ? await prepareCanvas() : (await guard()) ? {} : undefined
    return decision && leaveGuards.get(pane) === guard ? { ...decision, of: unsavedOf(guard, here) } : undefined
  }

  /** Bereitet alle Abgänge vor. Die Canvas meldet eine eigene Entscheidung an. `onAsk` läuft vor jeder Rückfrage. */
  async function prepare(
    panes: readonly PaneId[],
    current: () => boolean,
    onAsk?: () => void
  ): Promise<GuardDecision[] | undefined> {
    const decisions: GuardDecision[] = []
    const asked = guarded(panes)
    for (const pane of asked) {
      if (!current()) return undefined
      const guard = leaveGuards.get(pane)
      if (!guard || unsavedChecks.get(pane)?.() === false) continue
      const decision = await askGuard(pane, guard, onAsk)
      if (!decision) return undefined
      decisions.push(decision)
    }
    const files = await editing.prepareLeave(asked, current, onAsk)
    return files && [...decisions, ...files]
  }

  /** Wozu das Abschalten einer Erweiterung hier Ja bekam; gilt, bis ihre Felder schließen. */
  const agreed = new Map<string, readonly GuardDecision[]>()
  /** Hält das Feld etwas, wozu vor dem Abschalten von `plugin` niemand geantwortet hat? Dann bleibt es offen. */
  const unansweredOff = (plugin: string, pane: PaneId): boolean => !answersTo(agreed.get(plugin) ?? [], unsaved([pane]))

  return {
    guardPage,
    confirmPage,
    pageGuarded,
    pageUnsaved,
    agreeOff: (plugin: string, answers: readonly GuardDecision[]): void => void agreed.set(plugin, answers),
    unansweredOff,
    stayed: editing.leaveStayed,
    hasUnsaved,
    unsaved,
    confirm,
    /** Auch auf der Startseite fragt der Hauptprozess vor dem Neuladen nach Ungespeichertem. */
    follow: editing.follow,
    asking: computed(() => editing.asking),
    /** Vor dem Neuladen des Fensters: was die Bereiche dazu angemeldet haben (`addReloadCheck` in `stores/editing.ts`). */
    confirmReload: editing.confirmReload,
    /** Fragt vor dem Schließen und Neuladen des Fensters mit (`stores/window-reload.ts`). */
    addLeaveCheck: editing.addLeaveCheck,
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
    unsaved: guards.unsaved,
    confirm: guards.confirm,
    decide: guards.decide,
    prepare: guards.prepare,
    views: guards.views,
    confirmPage: guards.confirmPage,
    pageGuarded: guards.pageGuarded,
    pageUnsaved: guards.pageUnsaved,
    stayed: guards.stayed,
    agreeOff: guards.agreeOff
  }
}
