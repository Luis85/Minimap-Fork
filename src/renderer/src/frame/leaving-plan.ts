/**
 * Der Weg eines Wechsels im Hauptbereich, auf dem eine Ansicht aus dem Register gefragt werden kann
 * (oberflaechen-architektur/23): Er rechnet seinen Plan auf jedem Stand neu, weil der Nutzer weiterarbeiten kann, bis
 * alle Antworten da sind und gesichert ist. Den gewöhnlichen Weg geht `view-transitions.ts`.
 */
import type { PaneId } from '../../../shared/pane'
import { leavingOf } from './content-queries'
import { heldOf, sameHeld, type HeldContent } from './held-contents'
import { panes as panesIn } from './layout'
import { leave, type GuardDecision, type ViewLeaving } from './leaving'
import { heldLayoutsOf, viewOf, type Frame } from './main-view'
import { frontTab } from './tabs'
import { unsavedSince, type UnsavedState } from './unsaved-since'
import type { View } from './view-history'

/** Was ein Wechsel von den Wächtern braucht (`stores/leave-guards.ts`). */
export interface NavigationGuards {
  confirmPage?(next: View): Promise<boolean> | undefined
  /** Könnte eine Seite beim Verlassen fragen oder sichern? */
  pageGuarded?(): boolean
  hasUnsaved(panes: readonly PaneId[]): boolean
  /** Was in den Feldern ungespeichert ist, je Wächter mit seinem Stand. */
  unsaved(panes: readonly PaneId[]): UnsavedState
  confirm(panes: readonly PaneId[]): Promise<boolean>
  /** `asking` läuft, bevor eine Rückfrage steht. */
  prepare(panes: readonly PaneId[], current: () => boolean, asking?: () => void): Promise<GuardDecision[] | undefined>
  /** Wie `confirm`, nur wirken die Antworten zu Dateien noch nicht. */
  decide?(panes: readonly PaneId[], asking?: () => void): Promise<GuardDecision[] | undefined>
  /** Die Rückfragen der Ansichten aus dem Register (oberflaechen-architektur/23). */
  views?: ViewLeaving
}

/** Was die alten Seitenwächter gesagt haben und wozu. */
export interface PageAnswer {
  /** Sie haben gefragt: Die Antwort gilt nur auf diesem Stand. */
  readonly frame?: Frame
  /** Ob danach noch eine Seite etwas zu schützen hat, etwa das eben Verworfene. */
  readonly guarded: boolean
}

/** Ein Wechsel, der sich auf jedem Stand neu rechnen lässt. */
export interface Plan {
  from(now: Frame): Frame
  /** Ein Workspace kommt in den Tab. */
  workspace: boolean
  /** Zurück und Vor gelten nur dem Tab, der beim Wunsch vorn stand. */
  tab?: number | undefined
  page?: PageAnswer | undefined
  valid?: (() => boolean) | undefined
  accept(before: Frame, planned: Frame): void
}

interface Asking {
  /** Die Rückfrage eines Wächters steht. */
  asking(): void
  /** Auch ohne Frage an eine Ansicht, für die alten Wächter allein. */
  always?: boolean
}

export function sameFrame(a: Frame, b: Frame): boolean {
  return a.tabs === b.tabs && a.maximized === b.maximized && a.paneCount === b.paneCount
}

/**
 * Die Felder, die ein Plan verlassen: deren Inhalt danach in keinem Tab des Fensters mehr steht, montiert oder nicht,
 * etwa beim Schließen eines Tabs (app-rahmen/93). Ein Wechsel des Tabs verlässt nichts und fragt nie (Entscheidung 21):
 * Ein Feld, das dabei abgehängt wird, behält seinen Entwurf (`editing.park`).
 */
export function leavingPlan(before: Frame, planned: Frame): PaneId[] {
  return leavingOf(heldLayoutsOf(before), heldLayoutsOf(planned))
}

/** Gilt die Antwort der Seitenwächter noch? Nicht nach einem anderen Wechsel, und nicht nach einer neuen Eingabe. */
export function pageStands(answer: PageAnswer, now: Frame, guards: Pick<NavigationGuards, 'pageGuarded'>): boolean {
  if (answer.frame && !sameFrame(answer.frame, now)) return false
  return answer.guarded || !guards.pageGuarded?.()
}

/** Der Stand der Seitenwächter unmittelbar nach ihrer Antwort. */
export const pageAnswered = (guards: Pick<NavigationGuards, 'pageGuarded'>, frame?: Frame): PageAnswer => ({
  ...(frame && { frame }),
  guarded: guards.pageGuarded?.() ?? false
})

/** Rechnet den Plan auf dem Stand von jetzt. */
function planNow(frameNow: () => Frame, plan: Plan) {
  const planned = (): Frame => plan.from(frameNow())
  const holds = (frame: Frame, held: HeldContent): boolean => heldOf(frame).some((one) => sameHeld(one, held))
  const leaving = (): PaneId[] => leavingPlan(frameNow(), planned())
  return {
    planned,
    leaving,
    /** Das Fenster hält den Inhalt, und der Weg ließe ihn stehen, etwa nach einem Umzug in einen anderen Tab. */
    stays: (held: HeldContent): boolean => holds(frameNow(), held) && holds(planned(), held),
    paneStays(pane: PaneId): boolean {
      const held = heldLayoutsOf(frameNow()).some((layout) => panesIn(layout).some(({ id }) => id === pane))
      return held && !leaving().includes(pane)
    }
  }
}

/**
 * Erst die Ansichten, dann die alten Wächter, dann wirkt alles zusammen. Ändert sich der Hauptbereich inzwischen, gilt
 * der Plan auf dem neuen Stand, solange er genau das verlässt, wonach gefragt wurde; für einen Workspace und nach einem
 * Seitenwächter nur auf demselben. `undefined`: Es gibt nichts mehr zu fragen, etwa weil ein Ablauf davor gesichert hat;
 * dann gilt der gewöhnliche Weg.
 */
export async function leaveWithViews(
  { frameNow, guards }: { frameNow(): Frame; guards: NavigationGuards },
  views: ViewLeaving,
  plan: Plan,
  { asking, always = false }: Asking
): Promise<boolean | undefined> {
  const start = frameNow()
  const wanted = (): boolean =>
    plan.valid?.() !== false && (plan.tab === undefined || plan.tab === frontTab(frameNow().tabs)?.id)
  if (!wanted()) return false
  const now = planNow(frameNow, plan)
  const questions = () => views.moving(frameNow(), now.planned(), plan.workspace)
  if (!always && !questions().length) return undefined
  let revoked = false
  let page = plan.page && pageStands(plan.page, start, guards) ? plan.page : undefined
  /** Die Felder, nach denen die alten Wächter gefragt haben. */
  let asked: readonly PaneId[] = []
  let marks: ReturnType<typeof unsavedSince> | undefined

  function current(): boolean {
    if (revoked || !wanted()) return false
    if (plan.workspace && !sameFrame(start, frameNow())) return false
    if (page && !pageStands(page, frameNow(), guards)) return false
    return !asked.some(now.paneStays)
  }

  /** Fragt die Seitenwächter, wenn ihre Antwort noch fehlt; `false`: Einer sagt Nein. */
  async function pageLeaves(): Promise<boolean> {
    if (page) return true
    const frame = frameNow()
    const answer = guards.confirmPage?.(viewOf(now.planned()))
    if (answer && !(await answer)) return false
    page = pageAnswered(guards, answer && frame)
    return true
  }

  async function older(): Promise<readonly GuardDecision[] | undefined> {
    if (!(await pageLeaves()) || !current()) return undefined
    const leaving = now.leaving()
    marks = unsavedSince(() => guards.unsaved(now.leaving()))
    asked = leaving.filter((pane) => guards.hasUnsaved([pane]))
    if (!asked.length) return []
    const decisions = await (plan.workspace || !guards.decide
      ? guards.prepare(leaving, current, asking)
      : guards.decide(leaving, asking))
    marks.answered()
    return decisions
  }

  return leave({
    questions,
    stays: now.stays,
    hold: { asking, revoke: () => void (revoked = true) },
    older,
    current,
    settled: () => marks?.holds() ?? true,
    act: () => plan.accept(frameNow(), now.planned()),
    fail: views.fail
  })
}
