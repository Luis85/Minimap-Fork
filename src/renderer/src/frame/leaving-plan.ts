/**
 * Der Weg eines Wechsels im Hauptbereich, auf dem Ansichten oder bisherige Wächter gefragt werden
 * (oberflaechen-architektur/23): Er rechnet seinen Plan auf jedem Stand neu, weil der Nutzer weiterarbeiten kann, bis
 * alle Antworten da sind und gesichert ist. Ohne Rückfragen wechselt `view-transitions.ts` sofort.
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
  confirmPage(next: View, record: (of: UnsavedState) => void): Promise<boolean> | undefined
  /** Könnte eine Seite beim Verlassen fragen oder sichern? */
  pageGuarded(): boolean
  /** Was die Seiten dabei zu schützen haben, je Wächter mit seinem Stand. */
  pageUnsaved(): UnsavedState
  hasUnsaved(panes: readonly PaneId[]): boolean
  /** Was in den Feldern ungespeichert ist, je Wächter mit seinem Stand. */
  unsaved(panes: readonly PaneId[]): UnsavedState
  /** `asking` läuft, bevor eine Rückfrage steht. */
  prepare(
    panes: readonly PaneId[],
    current: () => boolean,
    asking?: () => void,
    checkFiles?: CheckFiles
  ): Promise<GuardDecision[] | undefined>
  /** Fragt die Wächter und Dateien, ohne ihre Antworten schon auszuführen. */
  decide(panes: readonly PaneId[], asking?: () => void, checkFiles?: CheckFiles): Promise<GuardDecision[] | undefined>
  /** Die Rückfragen der Ansichten aus dem Register (oberflaechen-architektur/23). */
  views: ViewLeaving
  /** Der Weg brach ab: Ein „Verwerfen“, das ein Wächter sich schon gemerkt hat, gilt nicht mehr. */
  stayed(): void
}

/** Merkt die Dateien, nach denen wirklich gefragt wird. Gehen noch alle mit diesem Wechsel? */
export type CheckFiles = (paths: readonly string[]) => boolean

/** Was die alten Seitenwächter gesagt haben und wozu. */
export interface PageAnswer {
  /** Sie haben gefragt: Die Antwort gilt nur auf diesem Stand. */
  readonly frame?: Frame
  /** Der Stand, dem jeder einzelne Wächter zugestimmt hat. */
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
 * Die Felder, deren Inhalt nach dem Wechsel in keinem Tab mehr steht, montiert oder nicht (app-rahmen/93).
 * Eine geparkte Datei kann schon umgezogen sein, während ihr Wächter noch unter dem leeren Feld steht. Bleiben
 * Feld und Datei erhalten, geht ihr Entwurf nicht mit. Schließt der Weg das alte Feld, prüft er den Wächter
 * weiterhin, bis das neue Feld ihn abgelöst hat.
 */
export function leavingPlan(before: Frame, planned: Frame, guards: Pick<NavigationGuards, 'unsaved'>): PaneId[] {
  if (before.tabs.list === planned.tabs.list && before.tabs.front !== planned.tabs.front) return []
  const from = heldLayoutsOf(before)
  const to = heldLayoutsOf(planned)
  const leaving = leavingOf(from, to)
  if (!leaving.length) return leaving
  const empty = new Set(
    from
      .flatMap(panesIn)
      .filter(({ content }) => !content)
      .map(({ id }) => id)
  )
  if (!empty.size) return leaving

  const kept = to.flatMap(panesIn)
  const stillEmpty = new Set(kept.filter(({ id, content }) => empty.has(id) && !content).map(({ id }) => id))
  const files = new Set(kept.flatMap(({ content }) => (content?.kind === 'file' ? [content.path] : [])))
  return leaving.filter((pane) => {
    if (!stillEmpty.has(pane)) return true
    // Erst ein weiter gehaltener Pfad nimmt das Feld aus der Prüfung. Nach dem Speichern ist es wieder sauber.
    const drafts = guards.unsaved([pane])
    return !drafts.length || drafts.some(([source]) => typeof source !== 'string' || !files.has(source))
  })
}

/** Was vorn bleibt, darf während des Wechsels weiter bearbeitet werden, etwa beim Schließen eines Tabs dahinter. */
export function pageStands(
  answer: PageAnswer,
  now: Frame,
  planned: Frame,
  guards: Pick<NavigationGuards, 'pageUnsaved'>
): boolean {
  if (viewOf(now) === viewOf(planned)) return true
  if (answer.frame && !sameFrame(answer.frame, now)) return false
  return answersTo([answer], guards.pageUnsaved())
}

/** Sammelt die Stände bei den einzelnen Fragen. Nach dem Warten dienen neue Eingaben nur noch zum Vergleich. */
export function askPage(guards: Pick<NavigationGuards, 'confirmPage'>, next: View, frame?: Frame) {
  const of: UnsavedState[number][] = []
  const pending = guards.confirmPage(next, (asked) => of.push(...asked))
  const page: PageAnswer = { ...(pending && frame && { frame }), of }
  return { page, pending }
}

interface PlanHost {
  frameNow(): Frame
  guards: NavigationGuards
}

/** Rechnet den Plan auf dem Stand von jetzt. */
function planNow({ frameNow, guards }: PlanHost, plan: Plan) {
  const planned = (): Frame => plan.from(frameNow())
  const holds = (frame: Frame, held: HeldContent): boolean => heldOf(frame).some((one) => sameHeld(one, held))
  const leaving = (): PaneId[] => leavingPlan(frameNow(), planned(), guards)
  const wanted = (): boolean =>
    plan.valid?.() !== false && (plan.tab === undefined || plan.tab === frontTab(frameNow().tabs)?.id)
  function paneStays(pane: PaneId): boolean {
    const held = heldLayoutsOf(frameNow()).some((layout) => panesIn(layout).some(({ id }) => id === pane))
    return held && !leaving().includes(pane)
  }
  return {
    planned,
    leaving,
    /** Gilt der Weg noch, samt der Antwort der Seite, und verlässt er, wonach gefragt wurde (`asked`)? */
    stands: (page: PageAnswer | undefined, asked: readonly PaneId[]): boolean =>
      wanted() && (!page || pageStands(page, frameNow(), planned(), guards)) && !asked.some(paneStays),
    /** Das Fenster hält den Inhalt, und der Weg ließe ihn stehen, etwa nach einem Umzug in einen anderen Tab. */
    stays: (held: HeldContent): boolean => holds(frameNow(), held) && holds(planned(), held)
  }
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
  if (!now.stands(plan.page, [])) return false
  const questions = () => views.moving(frameNow(), now.planned(), plan.workspace)
  if (!always && !questions().length) return undefined
  let revoked = false
  let page = plan.page
  /** Die Felder, nach denen die alten Wächter gefragt haben. */
  let asked: readonly PaneId[] = []
  // Eine Datei kann erst während einer anderen Frage schmutzig werden. Ihr bisheriges Feld kann schon
  // leer sein, obwohl der neue Halter den geparkten Entwurf erst noch übernimmt.
  const askedFiles = new Set<string>()

  function filesLeave(): boolean {
    return (
      !askedFiles.size ||
      // Ein gemerkter Platz für eine fehlende Datei hat noch keinen Editor.
      !heldLayoutsOf(now.planned())
        .flatMap(panesIn)
        .some(({ content }) => content?.kind === 'file' && askedFiles.has(content.path))
    )
  }

  function current(): boolean {
    if (revoked || (plan.workspace && !sameFrame(start, frameNow()))) return false
    return now.stands(page, asked) && filesLeave()
  }

  function checkFiles(paths: readonly string[]): boolean {
    for (const path of paths) askedFiles.add(path)
    return current()
  }

  /** Fragt die Seitenwächter, wenn ihre Antwort noch fehlt; `false`: Einer sagt Nein. */
  async function pageLeaves(): Promise<boolean> {
    if (page) return true
    const answer = askPage(guards, viewOf(now.planned()), frameNow())
    page = answer.page
    return !answer.pending || (await answer.pending)
  }

  async function older(): Promise<readonly GuardDecision[] | undefined> {
    if (!(await pageLeaves()) || !current()) return undefined
    const leaving = now.leaving()
    asked = leaving.filter((pane) => guards.hasUnsaved([pane]))
    if (!asked.length) return []
    return plan.workspace
      ? guards.prepare(leaving, current, asking, checkFiles)
      : guards.decide(leaving, asking, checkFiles)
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
