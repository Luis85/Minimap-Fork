import { defineStore } from 'pinia'
import { computed, shallowReactive } from 'vue'
import { inScope, type PaneId, type PaneScope } from '../../../shared/pane'
import type { View } from '../frame/view-history'
import { reportError } from '../errors/report-error'
import { m } from '../composables/use-i18n'
import { answersTo, unsavedOf, type GuardRequest, type UnsavedHere, type UnsavedState } from '../frame/leave-answers'
import { createViewLeaving, type GuardDecision, type GuardPreparation } from '../frame/leaving'
import type { CheckFiles } from '../frame/leaving-plan'
import { fileOf } from '../frame/content-queries'
import { panes } from '../frame/layout'
import { heldLayoutsOf, type Frame } from '../frame/main-view'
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
  /**
   * Seiten ohne Feld haben keine PaneId. Ein Ja gilt dem Stand bei Aufruf. Bei stiller Sicherung nennt
   * `keeps` die Fassung, die nach einem Ja bleiben darf. Bei `false` muss dann alles gesichert oder verworfen sein.
   */
  type PageGuard = (
    next: View,
    keeps: (at: ReturnType<UnsavedHere>) => void,
    signal?: AbortSignal
  ) => Promise<boolean> | undefined
  type PreparePage = GuardPreparation<[next: View]>
  interface PageRegistration {
    protects: UnsavedHere
    prepare: PreparePage | undefined
  }
  const pageGuards = shallowReactive(new Map<PageGuard, PageRegistration>())
  /** Eine neue Anmeldung desselben Wächters übernimmt keine Antwort aus der alten. Nur beim Abschalten gilt `prepare`. */
  function guardPage(guard: PageGuard, protects: UnsavedHere, prepare?: PreparePage) {
    const registration = { protects, prepare }
    pageGuards.set(guard, registration)
    return () => pageGuards.get(guard) === registration && pageGuards.delete(guard)
  }
  /** Was die Seiten gerade zu schützen haben, ohne zu fragen. */
  const pageUnsaved = (): UnsavedState => [...pageGuards.values()].flatMap((one) => unsavedOf(one, one.protects))
  /** Könnte ein Wechsel der Seite gerade fragen oder sichern, ohne ihn auszulösen? */
  const pageGuarded = (): boolean => pageUnsaved().length > 0

  /** Jeder Wächter sieht den Stand zu seiner eigenen Frage, auch wenn davor ein anderer gewartet hat. */
  function eachPage(visit: (guard: PageGuard, registration: PageRegistration) => Promise<boolean> | undefined) {
    let result: Promise<boolean> | undefined
    for (const [guard, registration] of pageGuards) {
      const ask = () => (pageGuards.get(guard) === registration ? visit(guard, registration) : undefined)
      result = result ? result.then((allowed) => allowed && (ask() ?? true)) : ask()
    }
    return result
  }

  function confirmOne(
    guard: PageGuard,
    registration: PageRegistration,
    next: View,
    record?: (of: UnsavedState) => void,
    signal?: AbortSignal
  ) {
    let of = unsavedOf(registration, registration.protects)
    const keeps = (at: ReturnType<UnsavedHere>) => (of = unsavedOf(registration, () => at))
    const pending = signal ? guard(next, keeps, signal) : guard(next, keeps)
    if (!pending) {
      record?.(of)
      return
    }
    return pending.then((allowed) => {
      if (allowed) record?.(of)
      return allowed
    })
  }

  function confirmPage(next: View, record?: (of: UnsavedState) => void) {
    return eachPage((guard, registration) => confirmOne(guard, registration, next, record))
  }

  /** Eine Antwort gilt nur für dieselbe Anmeldung und Fassung. Ob das Sichern gelang, prüft `holds` erst danach. */
  function pageDecision(
    guard: PageGuard,
    registration: PageRegistration,
    of: UnsavedState,
    decision: GuardDecision
  ): GuardDecision {
    const current = () =>
      pageGuards.get(guard) === registration && answersTo([{ of }], unsavedOf(registration, registration.protects))
    const { save } = decision
    return {
      ...decision,
      of,
      ...(save && { save: async () => current() && save() }),
      holds: () => current() && decision.holds?.() !== false
    }
  }

  /** Beim Abschalten: sofort `undefined` ohne Rückfrage, nach dem Warten bei Abbruch. Noch wirkt keine vorbereitete Wahl. */
  function preparePageOff(next: View, signal?: AbortSignal): Promise<readonly GuardDecision[] | undefined> | undefined {
    const answers: GuardDecision[] = []
    function ask(guard: PageGuard, registration: PageRegistration) {
      if (signal?.aborted) return Promise.resolve(false)
      const { prepare, protects } = registration
      if (!prepare)
        return confirmOne(
          guard,
          registration,
          next,
          (of) => {
            // Eine inzwischen verlassene Seite ohne aufgeschobene Wirkung braucht keine Antwort mehr.
            if (pageGuards.get(guard) === registration) answers.push(pageDecision(guard, registration, of, {}))
          },
          signal
        )
      const of = unsavedOf(registration, protects)
      if (!of.length) return
      const pending = signal && prepare.withSignal ? prepare.withSignal(signal, next) : prepare(next)
      return pending.then((decision) => {
        if (!decision || pageGuards.get(guard) !== registration) return false
        answers.push(pageDecision(guard, registration, of, decision))
        return true
      })
    }
    function failed(error: unknown) {
      reportError('Seite vor dem Abschalten verlassen', error)
      return undefined
    }
    try {
      return eachPage(ask)?.then((allowed) => (allowed ? answers : undefined), failed)
    } catch (error) {
      return Promise.resolve(failed(error))
    }
  }

  /**
   * Ein Feld mit einer Canvas mit ungeschriebenen Änderungen fragt, bevor ihre Ansicht verschwindet. `true`:
   * weiter. Gefragt wird, wenn ein Weg das Feld schließt (`navigate` in `stores/view.ts`).
   */
  type LeaveGuard = (request?: GuardRequest) => Promise<boolean>
  /** Wechsel des Besitzers und seines Stands sind ein Schritt, auch während andere Fenster noch entscheiden. */
  interface FieldGuard {
    ask: LeaveGuard
    unsaved: UnsavedHere | undefined
    prepare: GuardPreparation | undefined
  }
  const leaveGuards = shallowReactive(new Map<PaneId, FieldGuard>())
  function registerLeaveGuard(
    pane: PaneId,
    guard: LeaveGuard,
    unsaved?: UnsavedHere,
    prepare?: GuardPreparation
  ): void {
    leaveGuards.set(pane, { ask: guard, unsaved, prepare })
  }
  function unregisterLeaveGuard(pane: PaneId, guard: LeaveGuard): void {
    if (leaveGuards.get(pane)?.ask === guard) leaveGuards.delete(pane)
  }
  /** Eine Ansicht mit Wächter, etwa eine Canvas, hat in diesem Feld Ungespeichertes. */
  function hasGuardedUnsaved(pane: PaneId): boolean {
    return !!leaveGuards.get(pane)?.unsaved?.() || views.unsavedIn(pane)
  }
  /**
   * Fragt die Wächter der Felder, einen nach dem anderen; je Antwort der Stand dieses Wächters, auch wenn sein Feld
   * inzwischen einen anderen hat. `undefined`: Einer sagt Nein.
   */
  async function mayLeave(panes: PaneScope, request?: GuardRequest): Promise<GuardDecision[] | undefined> {
    const answers: GuardDecision[] = []
    for (const pane of guarded(inScope(leaveGuards.keys(), panes))) {
      const guard = leaveGuards.get(pane)
      if (!guard) continue
      if (!(await guard.ask(request))) return undefined
      answers.push({ of: unsavedOf(guard.ask, guard.unsaved, request?.window) })
    }
    return answers
  }
  /** Eine Ansicht mit Wächter, die nicht sagt, ob sie Ungespeichertes hat, wird gefragt. */
  const mayBeUnsaved = (pane: PaneId): boolean =>
    leaveGuards.has(pane) && !!(leaveGuards.get(pane)?.unsaved?.() ?? true)
  // Auch Fenster schließen und App beenden fragen die Canvas, nicht nur die Wege im Hauptbereich.
  editing.addLeaveCheck(
    (_revoke, asking) => mayLeave('all', { asking, window: true }),
    () => guarded(leaveGuards.keys()).some(mayBeUnsaved),
    () => unsavedGuards(guarded(leaveGuards.keys()), true)
  )
  /** Die Wächter der Felder mit Ungespeichertem. Eine Ansicht, die nicht sagt, ob sie welches hat, wird gefragt. */
  function unsavedGuards(panes: readonly PaneId[], observingWindow = false): UnsavedState {
    return panes.flatMap((pane) => {
      const guard = leaveGuards.get(pane)
      return guard ? unsavedOf(guard.ask, guard.unsaved, observingWindow) : []
    })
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
  async function decide(
    panes: readonly PaneId[],
    onAsk?: () => void,
    checkFiles?: CheckFiles
  ): Promise<GuardDecision[] | undefined> {
    const answers = await mayLeave(panes, onAsk && { asking: onAsk, window: false })
    const files = answers && (await editing.askLeave(guarded(panes), { ...(onAsk && { onAsk }), checkFiles }))
    return files && [...answers, ...files]
  }

  /** Fragt den Wächter eines Felds; `undefined`: Es bleibt, oder das Feld hat inzwischen einen anderen. */
  async function askGuard(
    pane: PaneId,
    guard: FieldGuard,
    onAsk?: () => void,
    signal?: AbortSignal
  ): Promise<GuardDecision | undefined> {
    const { ask, unsaved, prepare } = guard
    if (prepare) onAsk?.()
    const decision = prepare
      ? await (signal && prepare.withSignal ? prepare.withSignal(signal) : prepare())
      : (await ask())
        ? {}
        : undefined
    return decision && leaveGuards.get(pane) === guard ? { ...decision, of: unsavedOf(ask, unsaved) } : undefined
  }

  /** Bereitet alle Abgänge vor. Die Canvas meldet eine eigene Entscheidung an. `onAsk` läuft vor jeder Rückfrage. */
  async function prepare(
    panes: readonly PaneId[],
    current: () => boolean,
    onAsk?: () => void,
    checkFiles?: CheckFiles,
    editors?: readonly PaneId[],
    signal?: AbortSignal
  ): Promise<GuardDecision[] | undefined> {
    const decisions: GuardDecision[] = []
    const asked = guarded(panes)
    for (const pane of asked) {
      if (!current()) return undefined
      const guard = leaveGuards.get(pane)
      if (!guard || guard.unsaved?.() === false) continue
      const decision = await askGuard(pane, guard, onAsk, signal)
      if (!decision) return undefined
      decisions.push(decision)
    }
    const files = await editing.prepareLeave(editors ?? asked, current, onAsk, checkFiles, signal)
    return files && [...decisions, ...files]
  }

  /**
   * Beim Abschalten gehören die Feldwächter zum jetzigen Platz, die Editoren zum Pfad (erweiterungen/100).
   * Zieht eine Datei vor dem Zeichnen um, steht ihr Text noch unter dem alten Feld. Dessen übrige Wächter
   * werden dadurch nicht gefragt. Bei der Schlussprüfung zählt wieder die Zuordnung von jetzt.
   */
  function editorsOff(affected: readonly PaneId[]): ReadonlyMap<PaneId, string> {
    if (!frameNow || !affected.length) return new Map()
    const paths = heldLayoutsOf(frameNow())
      .flatMap(panes)
      .flatMap(({ id, content }) => (affected.includes(id) && content?.kind === 'file' ? [content.path] : []))
    return editing.editorsOf(new Set(paths), views.answered())
  }

  function unsavedOff(affected: readonly PaneId[]): UnsavedState {
    const editors = editorsOff(affected)
    return [...editing.unsaved([...editors.keys()]), ...unsavedGuards(guarded(affected))]
  }

  function prepareOff(affected: readonly PaneId[], current: () => boolean, onAsk: () => void, signal?: AbortSignal) {
    const editors = editorsOff(affected)
    // Ein inzwischen anders belegtes Feld darf weder eine Frage noch einen Schreibauftrag erben.
    const valid = () => {
      if (!current()) return false
      const now = editorsOff(affected)
      for (const [pane, path] of editors) if (now.get(pane) !== path) return false
      return true
    }
    return prepare(affected, valid, onAsk, valid, [...editors.keys()], signal)
  }

  /** Etwa ein Workspace-Wechsel, der noch auf eine Datei wartet. Seine Antwort gehört nur ihm. */
  function pendingDiscard(panes: readonly PaneId[], page: boolean): boolean {
    if (page && [...pageGuards.values()].some(({ prepare }) => prepare?.pendingDiscard?.())) return true
    return panes.some((pane) => leaveGuards.get(pane)?.prepare?.pendingDiscard?.())
  }

  /** Wozu das Abschalten einer Erweiterung hier Ja bekam; gilt, bis ihre Felder schließen. */
  const agreed = new Map<string, readonly GuardDecision[]>()
  /** Hält das Feld etwas, wozu vor dem Abschalten von `plugin` niemand geantwortet hat? Dann bleibt es offen. */
  const unansweredOff = (plugin: string, pane: PaneId): boolean =>
    !answersTo(agreed.get(plugin) ?? [], unsavedOff([pane]))

  return {
    guardPage,
    pendingDiscard,
    confirmPage,
    preparePageOff,
    pageGuarded,
    pageUnsaved,
    agreeOff: (plugin: string, answers: readonly GuardDecision[]): void => void agreed.set(plugin, answers),
    unansweredOff,
    unsavedOff,
    prepareOff,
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
    /** Auch ein verdecktes Feld hält die Datei. Bei einem Umzug zählt nur ein eindeutiges neues Feld. */
    heldFilePane(pane: PaneId, path: string): PaneId | undefined {
      if (!frameNow) return undefined
      const matches = heldLayoutsOf(frameNow())
        .flatMap(panes)
        .filter(({ content }) => fileOf(content) === path)
      if (matches.some(({ id }) => id === pane)) return pane
      return matches.length === 1 ? matches[0]?.id : undefined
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
    decide: guards.decide,
    prepare: guards.prepare,
    unsavedOff: guards.unsavedOff,
    prepareOff: guards.prepareOff,
    views: guards.views,
    confirmPage: guards.confirmPage,
    preparePageOff: guards.preparePageOff,
    pendingDiscard: guards.pendingDiscard,
    pageGuarded: guards.pageGuarded,
    pageUnsaved: guards.pageUnsaved,
    stayed: guards.stayed,
    agreeOff: guards.agreeOff
  }
}
