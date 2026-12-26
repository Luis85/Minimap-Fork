/**
 * Der Weg eines Wechsels im Hauptbereich, auf dem eine Ansicht aus dem Register gefragt werden kann
 * (oberflaechen-architektur/23): Er rechnet seinen Plan auf jedem Stand neu, weil der Nutzer weiterarbeiten kann, bis
 * alle Antworten da sind und gesichert ist. Den gewöhnlichen Weg geht `view-transitions.ts`.
 */
import type { PaneId } from '../../../shared/pane'
import { leavingOf } from './content-queries'
import { heldOf, sameHeld, type HeldContent } from './held-contents'
import { panes as panesIn } from './layout'
import { answersTo, type UnsavedState } from './leave-answers'
import { leave, type GuardDecision, type ViewLeaving } from './leaving'
import { heldLayoutsOf, viewOf, type Frame } from './main-view'
import { frontTab } from './tabs'
import type { View } from './view-history'

/** Was ein Wechsel von den Wächtern braucht (`stores/leave-guards.ts`). */
export interface NavigationGuards {
  confirmPage(next: View): Promise<boolean> | undefined
  /** Könnte eine Seite beim Verlassen fragen oder sichern? */
  pageGuarded(): boolean
  /** Was die Seiten dabei zu schützen haben, je Wächter mit seinem Stand. */
  pageUnsaved(): UnsavedState
  hasUnsaved(panes: readonly PaneId[]): boolean
  /** Was in den Feldern ungespeichert ist, je Wächter mit seinem Stand. */
  unsaved(panes: readonly PaneId[]): UnsavedState
  /** `leavingNow`: die Felder, die der Weg vor dem Wirken verlässt; `undefined`: Er gilt nicht mehr, und alles bleibt. */
  confirm(panes: readonly PaneId[], leavingNow: () => readonly PaneId[] | undefined): Promise<boolean>
  /** `asking` läuft, bevor eine Rückfrage steht. */
  prepare(panes: readonly PaneId[], current: () => boolean, asking?: () => void): Promise<GuardDecision[] | undefined>
  /** Wie `confirm`, nur wirken die Antworten zu Dateien noch nicht. */
  decide(panes: readonly PaneId[], asking?: () => void): Promise<GuardDecision[] | undefined>
  /** Die Rückfragen der Ansichten aus dem Register (oberflaechen-architektur/23). */
  views: ViewLeaving
  /** Der Weg brach ab: Ein „Verwerfen“, das ein Wächter sich schon gemerkt hat, gilt nicht mehr. */
  stayed(): void
}

/** Was die alten Seitenwächter gesagt haben und wozu. */
export interface PageAnswer {
  /** Sie haben gefragt: Die Antwort gilt nur auf diesem Stand. */
  readonly frame?: Frame
  /** Was die Seiten danach noch zu schützen haben, etwa das eben Verworfene. */
  readonly of: UnsavedState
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
export function pageStands(answer: PageAnswer, now: Frame, guards: Pick<NavigationGuards, 'pageUnsaved'>): boolean {
  if (answer.frame && !sameFrame(answer.frame, now)) return false
  return answersTo([answer], guards.pageUnsaved())
}

/** Der Stand der Seitenwächter unmittelbar nach ihrer Antwort. */
export const pageAnswered = (guards: Pick<NavigationGuards, 'pageUnsaved'>, frame?: Frame): PageAnswer => ({
  ...(frame && { frame }),
  of: guards.pageUnsaved()
})

interface PlanHost {
  frameNow(): Frame
  guards: NavigationGuards
}

/** Rechnet den Plan auf dem Stand von jetzt. */
function planNow({ frameNow, guards }: PlanHost, plan: Plan) {
  const planned = (): Frame => plan.from(frameNow())
  const holds = (frame: Frame, held: HeldContent): boolean => heldOf(frame).some((one) => sameHeld(one, held))
  const leaving = (): PaneId[] => leavingPlan(frameNow(), planned())
  const wanted = (): boolean =>
    plan.valid?.() !== false && (plan.tab === undefined || plan.tab === frontTab(frameNow().tabs)?.id)
  function paneStays(pane: PaneId): boolean {
    const held = heldLayoutsOf(frameNow()).some((layout) => panesIn(layout).some(({ id }) => id === pane))
    return held && !leaving().includes(pane)
  }
  /**
   * Was vorn steht, bleibt vorn, etwa beim Schließen eines Tabs dahinter: Dort schreibt man weiter, auch wenn die Seite
   * vorher gefragt wurde oder still gesichert hat, wie ein Whiteboard.
   */
  const frontStays = (): boolean => viewOf(frameNow()) === viewOf(planned())
  return {
    planned,
    leaving,
    wanted,
    /** Gilt der Weg noch, samt der Antwort der Seite, und verlässt er, wonach gefragt wurde (`asked`)? */
    stands: (page: PageAnswer | undefined, asked: readonly PaneId[]): boolean =>
      wanted() && (!page || frontStays() || pageStands(page, frameNow(), guards)) && !asked.some(paneStays),
    /** Das Fenster hält den Inhalt, und der Weg ließe ihn stehen, etwa nach einem Umzug in einen anderen Tab. */
    stays: (held: HeldContent): boolean => holds(frameNow(), held) && holds(planned(), held)
  }
}

/**
 * Der gewöhnliche Weg, nur mit alten Wächtern: Auch er rechnet nach dem Sichern neu und nimmt nichts mit, wonach nicht
 * gefragt wurde, etwa ein Feld, das inzwischen dazukam, oder einen anderen Tab, der jetzt vorn steht.
 */
export async function leaveGuarded(host: PlanHost, plan: Plan, leaving: readonly PaneId[]): Promise<boolean> {
  const { frameNow, guards } = host
  const now = planNow(host, plan)
  const asked = leaving.filter((pane) => guards.hasUnsaved([pane]))
  const allowed = await guards.confirm(leaving, () => (now.stands(plan.page, asked) ? now.leaving() : undefined))
  if (!allowed || !now.stands(plan.page, asked) || now.leaving().some((pane) => !leaving.includes(pane) && guards.hasUnsaved([pane]))) return false
  plan.accept(frameNow(), now.planned())
  return true
}

/**
 * Erst die Ansichten, dann die alten Wächter, dann wirkt alles zusammen. Ändert sich der Hauptbereich inzwischen, gilt
 * der Plan auf dem neuen Stand, solange er genau das verlässt, wonach gefragt wurde; für einen Workspace und nach einem
 * Seitenwächter nur auf demselben. `undefined`: Es gibt nichts mehr zu fragen, etwa weil ein Ablauf davor gesichert hat;
 * dann gilt der gewöhnliche Weg.
 */
export async function leaveWithViews(
  host: PlanHost,
  plan: Plan,
  { asking, always = false }: Asking
): Promise<boolean | undefined> {
  const { frameNow, guards } = host
  const { views } = guards
  const start = frameNow()
  const now = planNow(host, plan)
  if (!now.wanted()) return false
  const questions = () => views.moving(frameNow(), now.planned(), plan.workspace)
  if (!always && !questions().length) return undefined
  let revoked = false
  let page = plan.page && pageStands(plan.page, start, guards) ? plan.page : undefined
  /** Die Felder, nach denen die alten Wächter gefragt haben. */
  let asked: readonly PaneId[] = []

  function current(): boolean {
    if (revoked || (plan.workspace && !sameFrame(start, frameNow()))) return false
    return now.stands(page, asked)
  }

  /** Fragt die Seitenwächter, wenn ihre Antwort noch fehlt; `false`: Einer sagt Nein. */
  async function pageLeaves(): Promise<boolean> {
    if (page) return true
    const frame = frameNow()
    const answer = guards.confirmPage(viewOf(now.planned()))
    if (answer && !(await answer)) return false
    page = pageAnswered(guards, answer && frame)
    return true
  }

  async function older(): Promise<readonly GuardDecision[] | undefined> {
    if (!(await pageLeaves()) || !current()) return undefined
    const leaving = now.leaving()
    asked = leaving.filter((pane) => guards.hasUnsaved([pane]))
    if (!asked.length) return []
    return plan.workspace ? guards.prepare(leaving, current, asking) : guards.decide(leaving, asking)
  }

  return leave({
    questions,
    stays: now.stays,
    hold: { asking, revoke: () => void (revoked = true) },
    older,
    current,
    unsaved: () => guards.unsaved(now.leaving()),
    act: () => plan.accept(frameNow(), now.planned()),
    fail: views.fail
  })
}
