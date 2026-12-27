import type { Layout } from './layout'
import {
  leaveWithViews,
  leavingPlan,
  pageAnswered,
  pageStands,
  sameFrame,
  type NavigationGuards,
  type PageAnswer,
  type Plan
} from './leaving-plan'
import { advance, viewOf, workspaceFrame, type Frame, type NavigationStep, type Step } from './main-view'
import { frontTab } from './tabs'
import type { View } from './view-history'

interface NavigationHost {
  frameNow(): Frame
  /** `workspace`: Ein Workspace kam in seinen Tab, ein Eintrag in dessen Verlauf, auch wenn die Tabs gleich blieben. */
  commit(after: Frame, workspace?: boolean, edited?: boolean): void
  restored(): void
  moved(): void
  guards: NavigationGuards
}

/**
 * Ein Wechsel ohne den Nutzer (ein Agent zeigt etwas, agenten-zugriff/10): Er fragt nie und sichert nie. Müsste er das,
 * oder darf `mayShow` die Ansicht nicht, bleibt alles, und `refused` sagt es, statt dass es wie ein Fehlschlag aussieht.
 */
interface QuietSwitch {
  /** Darf die Ansicht `next` jetzt von selbst nach vorn? Gefragt unmittelbar vor dem Wechsel. */
  mayShow(next: View): boolean
  refused(): void
}

/** Wie ein Wechsel geschieht, soweit es seinen Aufrufer angeht. */
export interface NavigateHow {
  /** Gilt der Wunsch noch? Gefragt unmittelbar vor dem Wechsel. */
  valid?: () => boolean
  /** Läuft, sobald der neue Stand steht: ohne Rückfrage noch vor dem Ende des Aufrufs. */
  onCommit?: () => void
  quiet?: QuietSwitch
}

type TransitionHow = NavigateHow & { ask?: boolean }

function exactRestore(step: Step): boolean {
  return step.type === 'restore' && step.view.kind === 'open' && !!step.view.restoreShares
}

interface WorkspaceSwitch {
  /** Der Entwurf, zu dem der Workspace-Tab danach gehört (app-rahmen/93). */
  workspaceId?: string
  valid?: () => boolean
  onCommit?: () => void
}

/** Plant zusammengehörige Schritte und bestätigt Abgänge, bevor der Store den neuen Stand übernimmt. */
export function createViewTransitions({ frameNow, commit, guards, restored, moved }: NavigationHost) {
  /**
   * Der eine Weg, die Ansicht zu ändern. Mehrere Schritte gelten als ein
   * Wechsel: Der Verlauf sieht nur das Ergebnis, etwa „zurück zum Raster, dann
   * das Board“. Geht dabei ein Feld mit ungespeicherten Änderungen (Datei oder
   * Canvas), fragt erst sein Wächter; mit „Abbrechen“ bleibt alles (`false`).
   * Sonst wirkt der Wechsel sofort, noch vor dem Ende des Aufrufs.
   * `ask: false` für Wege, die von selbst geschehen (gelöschte Datei, beendete
   * Session, `/clear`): Sie fragen nicht. Mit `quiet` fragt er auch nicht, bleibt aber, wo er fragen müsste.
   * Hat eine Ansicht aus dem Register Ungespeichertes, das geht, antwortet sie selbst (`leaveWithViews`).
   */
  function navigate(steps: NavigationStep | readonly NavigationStep[], how: TransitionHow = {}): Promise<boolean> {
    const going = navigateWithIntent(steps, how, how.ask !== false)
    return how.ask === false || how.quiet ? going : orStays(going)
  }

  /** Bleibt der Weg ohne Wirkung, gilt auch kein „Verwerfen“ mehr, das ein alter Wächter sich gemerkt hat. */
  async function orStays(going: Promise<boolean>): Promise<boolean> {
    let went = false
    try {
      went = await going
      return went
    } finally {
      if (!went) guards.stayed()
    }
  }

  /** Müsste bei diesem Plan eine Ansicht aus dem Register antworten? Fragt und sichert nichts. */
  const asksViews = (before: Frame, planned: Frame, workspace: boolean): boolean =>
    guards.views.moving(before, planned, workspace).length > 0

  /** Fragt die Ansichten und wechselt; gibt es dann nichts mehr zu fragen, geht `plain` weiter. */
  async function askingViews(plan: Plan, plain: () => Promise<boolean>): Promise<boolean> {
    const done = await guards.views.queued((asking) => leaveWithViews({ frameNow, guards }, plan, { asking }))
    return done ?? plain()
  }

  /**
   * Nur alte Wächter haben Ungespeichertes, aber eine Ansicht könnte während ihrer Fragen welches bekommen: derselbe Weg
   * wie mit einer Frage an sie, nur ohne auf einen anderen Ablauf zu warten.
   */
  async function besideViews(plan: Plan): Promise<boolean> {
    return (await leaveWithViews({ frameNow, guards }, plan, { asking: () => undefined, always: true })) === true
  }

  /** Ginge der Plan ohne Rückfrage und ohne Sichern? Die Wächter selbst laufen dabei nicht. */
  function staysQuiet(before: Frame, planned: Frame, quiet: QuietSwitch): boolean {
    if (guards.pageGuarded() || asksViews(before, planned, false)) return false
    return !guards.hasUnsaved(leavingPlan(before, planned)) && quiet.mayShow(viewOf(planned))
  }

  /** Übernimmt den Plan. */
  function take(list: readonly Step[], before: Frame, planned: Frame, edited: boolean, how: TransitionHow): void {
    commit(planned, false, edited)
    if (list.some(({ type }) => type === 'restore')) restored()
    if (viewOf(before) !== viewOf(planned) && list.some(({ type }) => type === 'move')) moved()
    how.onCommit?.()
  }

  /** Ein Wechsel, der nicht fragt; mit `quiet` bleibt er, wo er fragen müsste. */
  function goUnasked(
    list: readonly Step[],
    before: Frame,
    planned: Frame,
    edited: boolean,
    how: TransitionHow
  ): boolean {
    const goes = !how.quiet || staysQuiet(before, planned, how.quiet)
    if (goes) take(list, before, planned, edited, how)
    else how.quiet?.refused()
    return goes
  }

  /** Die Antwort der Seite, wenn sie auf diesem Stand noch gilt. */
  const stillAnswered = (answer: PageAnswer | undefined, now: Frame): PageAnswer | undefined =>
    answer && pageStands(answer, now, guards) ? answer : undefined

  function navigateWithIntent(
    steps: NavigationStep | readonly NavigationStep[],
    how: TransitionHow,
    edited: boolean,
    pageAnswer?: PageAnswer
  ): Promise<boolean> {
    if (how.valid?.() === false) return Promise.resolve(false)
    const list: readonly Step[] = Array.isArray(steps) ? steps : [steps as NavigationStep]
    const before = frameNow()
    const planned = list.reduce(advance, before)
    if (how.quiet || how.ask === false) return Promise.resolve(goUnasked(list, before, planned, edited, how))
    const workspace = list.some(exactRestore)
    const page = stillAnswered(pageAnswer, before)
    const plan: Plan = {
      from: (now) => list.reduce(advance, now),
      workspace,
      tab: list.some(({ type }) => type === 'restore') ? frontTab(before.tabs)?.id : undefined,
      page,
      valid: how.valid,
      accept: (now, next) => take(list, now, next, edited, how)
    }
    if (asksViews(before, planned, workspace))
      return askingViews(plan, () => navigateWithIntent(steps, how, edited, page))
    if (workspace) return confirmWorkspace(plan)
    const answer = page ? undefined : guards.confirmPage(viewOf(planned))
    if (answer)
      return answer.then((ok) =>
        ok && sameFrame(before, frameNow())
          ? navigateWithIntent(steps, how, edited, pageAnswered(guards, before))
          : false
      )
    return leavePanes({ ...plan, page: page ?? pageAnswered(guards) })
  }

  /** Die Ansichten und die Seite sind gefragt: Ohne Ungespeichertes in den Feldern wirkt der Wechsel sofort. */
  function leavePanes(plan: Plan): Promise<boolean> {
    const before = frameNow()
    const planned = plan.from(before)
    const leaving = leavingPlan(before, planned)
    // Prüfung und Wechsel gehören in denselben Schritt. Sonst kann „Zurück“ inzwischen einem anderen Tab gelten.
    if (guards.hasUnsaved(leaving)) return besideViews(plan)
    plan.accept(before, planned)
    return Promise.resolve(true)
  }

  /** Wechselt den Workspace erst, wenn derselbe Plan noch gilt und alle Abgänge bestätigt sind. */
  async function switchWorkspace(target: Layout | undefined, options: WorkspaceSwitch = {}): Promise<boolean> {
    const starting = (): boolean => viewOf(frameNow()).kind === 'starting'
    if (starting()) return false
    const plan: Plan = {
      from: (now) => workspaceFrame(now, target, options.workspaceId),
      workspace: true,
      valid: () => !starting() && (options.valid?.() ?? true),
      accept(_now, planned) {
        options.onCommit?.()
        commit(planned, true, false)
        restored()
      }
    }
    return orStays(confirmWorkspace(plan))
  }

  /** Fragt der Reihe nach Ansichten, Seite und Felder; `plan.accept` läuft nur auf dem Stand, zu dem gefragt wurde. */
  async function confirmWorkspace(plan: Plan): Promise<boolean> {
    const before = frameNow()
    const after = plan.from(before)
    if (asksViews(before, after, true)) return askingViews(plan, () => confirmWorkspace(plan))
    const current = (): boolean => sameFrame(before, frameNow()) && plan.valid?.() !== false
    if (!current()) return false
    const known = stillAnswered(plan.page, before)
    const answer = known ? undefined : guards.confirmPage(viewOf(after))
    if (!answer) return leaveWorkspace({ ...plan, page: known ?? pageAnswered(guards) })
    if (!(await answer) || !current()) return false
    const next = { ...plan, page: pageAnswered(guards, before) }
    // Während der Frage zur Seite kann eine Ansicht Ungespeichertes bekommen haben.
    if (asksViews(before, after, true)) return askingViews(next, () => confirmWorkspace(next))
    return leaveWorkspace(next)
  }

  /** Die Ansichten und die Seite sind gefragt: Jetzt die Felder, dann der Wechsel. */
  async function leaveWorkspace(plan: Plan): Promise<boolean> {
    const before = frameNow()
    const after = plan.from(before)
    if (guards.hasUnsaved(leavingPlan(before, after))) return besideViews(plan)
    plan.accept(before, after)
    return true
  }

  return { navigate, switchWorkspace }
}
