import type { PaneId } from '../../../shared/pane'
import type { Layout } from './layout'
import { leavingOf } from './content-queries'
import { advance, heldLayoutsOf, viewOf, workspaceFrame, type Frame, type NavigationStep, type Step } from './main-view'
import { leave, type ViewLeaving } from './leaving'
import type { LeaveDecision } from './view-contract'
import type { View } from './view-history'

interface NavigationHost {
  frameNow(): Frame
  /** `workspace`: Ein Workspace kam in seinen Tab, ein Eintrag in dessen Verlauf, auch wenn die Tabs gleich blieben. */
  commit(after: Frame, workspace?: boolean, edited?: boolean): void
  restored(): void
  moved(): void
  guards: {
    confirmPage?(next: View): Promise<boolean> | undefined
    /** Könnte eine Seite beim Verlassen fragen oder sichern? */
    pageGuarded?(): boolean
    hasUnsaved(panes: readonly PaneId[]): boolean
    confirm(panes: readonly PaneId[]): Promise<boolean>
    prepare(panes: readonly PaneId[], current: () => boolean): Promise<LeaveDecision[] | undefined>
    /** Wie `confirm`, nur wirken die Antworten zu Dateien noch nicht. */
    decide?(panes: readonly PaneId[]): Promise<LeaveDecision[] | undefined>
    /** Die Rückfragen der Ansichten aus dem Register (oberflaechen-architektur/23). */
    views?: ViewLeaving
  }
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

/** Ein Wechsel, der sich auf jedem Stand neu rechnen lässt, für die Rückfragen der Ansichten. */
interface Plan {
  from(now: Frame): Frame
  /** Ein Workspace kommt in den Tab. */
  workspace: boolean
  /** Die alten Seitenwächter haben schon geantwortet. */
  pageChecked?: boolean
  valid?: (() => boolean) | undefined
  accept(before: Frame, planned: Frame): void
}

interface WorkspaceSwitch {
  /** Der Entwurf, zu dem der Workspace-Tab danach gehört (app-rahmen/93). */
  workspaceId?: string
  valid?: () => boolean
  onCommit?: () => void
}

/**
 * Die Felder, die ein Plan verlassen: deren Inhalt danach in keinem Tab des Fensters mehr steht, montiert oder nicht,
 * etwa beim Schließen eines Tabs (app-rahmen/93). Ein Wechsel des Tabs verlässt nichts und fragt nie (Entscheidung 21):
 * Ein Feld, das dabei abgehängt wird, behält seinen Entwurf (`editing.park`).
 */
function leavingPlan(before: Frame, planned: Frame): PaneId[] {
  return leavingOf(heldLayoutsOf(before), heldLayoutsOf(planned))
}

function sameFrame(a: Frame, b: Frame): boolean {
  return a.tabs === b.tabs && a.maximized === b.maximized && a.paneCount === b.paneCount
}

/**
 * Fragt für Felder, die gehen, wie beim Schließen einer geänderten Datei (Speichern, Verwerfen, Abbrechen) und führt
 * die Antworten aus, sobald alle feststehen; `false`: abgebrochen, ein Speichern scheiterte oder `current` gilt nicht
 * mehr. Auch vor dem Abschalten einer Erweiterung, deren Felder dann schließen (erweiterungen/08).
 */
export async function finishPanes(
  guards: Pick<NavigationHost['guards'], 'prepare'>,
  leaving: readonly PaneId[],
  current: () => boolean
): Promise<boolean> {
  const decisions = await guards.prepare(leaving, current)
  if (!decisions) return false
  for (const decision of decisions) {
    if (!current() || (decision.save && !(await decision.save()))) return false
  }
  if (!current()) return false
  for (const decision of decisions) decision.finish?.()
  return true
}

/**
 * Der Weg, auf dem mindestens eine Ansicht aus dem Register gefragt wird (oberflaechen-architektur/23): erst sie, dann
 * die alten Wächter, dann wirkt alles zusammen. Ändert sich der Hauptbereich inzwischen, gilt der Plan auf dem neuen
 * Stand, solange er nichts Ungefragtes verlässt; für einen Workspace und nach einem Seitenwächter nur auf demselben.
 * `undefined`: Es gibt nichts mehr zu fragen, etwa weil ein Ablauf davor gesichert hat; dann gilt der gewöhnliche Weg.
 */
async function leaveWithViews(
  { frameNow, guards }: Pick<NavigationHost, 'frameNow' | 'guards'>,
  views: ViewLeaving,
  plan: Plan
): Promise<boolean | undefined> {
  if (plan.valid?.() === false) return false
  let before = frameNow()
  const questions = () => views.moving(frameNow(), plan.from(frameNow()), plan.workspace)
  if (!questions().length) return undefined
  let exact = plan.workspace
  let revoked = false
  /** Die Felder, nach denen die alten Wächter gefragt haben. */
  let asked: ReadonlySet<PaneId> | undefined
  const leavingNow = (): PaneId[] => leavingPlan(frameNow(), plan.from(frameNow()))
  const current = (): boolean => {
    if (revoked || plan.valid?.() === false || (exact && !sameFrame(before, frameNow()))) return false
    return !asked || !leavingNow().some((pane) => !asked?.has(pane) && guards.hasUnsaved([pane]))
  }
  async function older(): Promise<readonly LeaveDecision[] | undefined> {
    const page = plan.pageChecked ? undefined : guards.confirmPage?.(viewOf(plan.from(frameNow())))
    if (page) {
      // Wie sonst gilt die Antwort des Wächters nur auf dem Stand, auf dem er gefragt wurde.
      before = plan.workspace ? before : frameNow()
      exact = true
      if (!(await page)) return undefined
    }
    if (!current()) return undefined
    const leaving = leavingNow()
    asked = new Set(leaving.filter((pane) => guards.hasUnsaved([pane])))
    if (!asked.size) return []
    return plan.workspace || !guards.decide ? guards.prepare(leaving, current) : guards.decide(leaving)
  }
  return leave({
    questions,
    hold: { asking: () => undefined, revoke: () => void (revoked = true) },
    older,
    current,
    act: () => plan.accept(frameNow(), plan.from(frameNow())),
    fail: views.fail
  })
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
    return navigateWithIntent(steps, how, how.ask !== false)
  }

  /** Müsste bei diesem Plan eine Ansicht aus dem Register antworten? Fragt und sichert nichts. */
  const asksViews = (before: Frame, planned: Frame, workspace: boolean): boolean =>
    !!guards.views?.moving(before, planned, workspace).length

  /** Fragt die Ansichten und wechselt; gibt es dann nichts mehr zu fragen, geht `plain` weiter. */
  async function askingViews(plan: Plan, plain: () => Promise<boolean>): Promise<boolean> {
    const { views } = guards
    const done = await views?.queued(() => leaveWithViews({ frameNow, guards }, views, plan))
    return done ?? plain()
  }

  /** Ginge der Plan ohne Rückfrage und ohne Sichern? Die Wächter selbst laufen dabei nicht. */
  function staysQuiet(before: Frame, planned: Frame, quiet: QuietSwitch): boolean {
    if (guards.pageGuarded?.() || asksViews(before, planned, false)) return false
    return !guards.hasUnsaved(leavingPlan(before, planned)) && quiet.mayShow(viewOf(planned))
  }

  /** Übernimmt den Plan. */
  function take(list: readonly Step[], before: Frame, planned: Frame, edited: boolean, how: TransitionHow): void {
    commit(planned, false, edited)
    if (list.some(({ type }) => type === 'restore')) restored()
    if (viewOf(before) !== viewOf(planned) && list.some(({ type }) => type === 'move')) moved()
    how.onCommit?.()
  }

  function navigateWithIntent(
    steps: NavigationStep | readonly NavigationStep[],
    how: TransitionHow,
    edited: boolean,
    pageChecked = false
  ): Promise<boolean> {
    if (how.valid?.() === false) return Promise.resolve(false)
    const list: readonly Step[] = Array.isArray(steps) ? steps : [steps as NavigationStep]
    const before = frameNow()
    const planned = list.reduce(advance, before)
    if (how.quiet) {
      if (!staysQuiet(before, planned, how.quiet)) {
        how.quiet.refused()
        return Promise.resolve(false)
      }
      take(list, before, planned, edited, how)
      return Promise.resolve(true)
    }
    const workspace = list.some(exactRestore)
    if (how.ask !== false && asksViews(before, planned, workspace)) {
      const plan: Plan = {
        from: (now) => list.reduce(advance, now),
        workspace,
        pageChecked,
        valid: how.valid,
        accept: (now, next) => take(list, now, next, edited, how)
      }
      return askingViews(plan, () => navigateWithIntent(steps, how, edited, pageChecked))
    }
    if (how.ask !== false && workspace) {
      return confirmWorkspace(
        before,
        planned,
        () => {
          commit(planned, false, edited)
          restored()
          how.onCommit?.()
        },
        how.valid
      )
    }
    if (!pageChecked && how.ask !== false) {
      const answer = guards.confirmPage?.(viewOf(planned))
      if (answer)
        return answer.then((ok) =>
          ok && sameFrame(before, frameNow()) ? navigateWithIntent(steps, how, edited, true) : false
        )
    }
    const leaving = leavingPlan(before, planned)
    if (how.ask === false || !guards.hasUnsaved(leaving)) {
      take(list, before, planned, edited, how)
      return Promise.resolve(true)
    }
    return guards.confirm(leaving).then((allowed) => {
      if (allowed) return navigateWithIntent(list as readonly NavigationStep[], { ...how, ask: false }, edited)
      return false
    })
  }

  /** Wechselt den Workspace erst, wenn derselbe Plan noch gilt und alle Abgänge bestätigt sind. */
  async function switchWorkspace(target: Layout | undefined, options: WorkspaceSwitch = {}): Promise<boolean> {
    const before = frameNow()
    const shown = viewOf(before)
    if (shown.kind === 'starting') return false
    const after = workspaceFrame(before, target, options.workspaceId)
    const accept = (planned: Frame): void => {
      options.onCommit?.()
      commit(planned, true, false)
      restored()
    }
    if (asksViews(before, after, true)) {
      const plan: Plan = {
        from: (now) => workspaceFrame(now, target, options.workspaceId),
        workspace: true,
        valid: options.valid,
        accept: (_now, planned) => accept(planned)
      }
      return askingViews(plan, () => switchWorkspace(target, options))
    }
    return confirmWorkspace(before, after, () => accept(after), options.valid)
  }

  async function confirmWorkspace(
    before: Frame,
    after: Frame,
    accept: () => void,
    valid?: () => boolean
  ): Promise<boolean> {
    const current = (): boolean => sameFrame(before, frameNow()) && (valid?.() ?? true)
    const leaving = leavingPlan(before, after)
    if (!current()) return false
    const answer = guards.confirmPage?.(viewOf(after))
    if (answer && (!(await answer) || !current())) return false
    if (guards.hasUnsaved(leaving) && !(await finishPanes(guards, leaving, current))) return false
    accept()
    return true
  }

  return { navigate, switchWorkspace }
}
