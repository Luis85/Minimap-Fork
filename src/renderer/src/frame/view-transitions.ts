import type { PaneId } from '../../../shared/pane'
import type { LeaveDecision } from '../explorer/edit-guard'
import type { Layout } from './layout'
import {
  advance,
  arrangementOf,
  closingOf,
  leavingOf,
  mountedLayoutsOf,
  viewOf,
  workspaceFrame,
  type Frame,
  type NavigationStep,
  type Step
} from './main-view'
import type { View } from './view-history'

export interface WorkspaceHistory {
  mode: 'record' | 'reset'
  before: View
}

interface NavigationHost {
  frameNow(): Frame
  commit(after: Frame, workspaceHistory?: WorkspaceHistory, edited?: boolean): void
  restored(): void
  moved(): void
  guards: {
    confirmPage?(next: View): Promise<boolean> | undefined
    hasUnsaved(panes: readonly PaneId[]): boolean
    confirm(panes: readonly PaneId[]): Promise<boolean>
    prepare(panes: readonly PaneId[], current: () => boolean): Promise<LeaveDecision[] | undefined>
  }
}

function exactRestore(step: Step): boolean {
  return step.type === 'restore' && step.view.kind === 'open' && !!step.view.restoreShares
}

interface WorkspaceSwitch {
  history?: 'record' | 'reset'
  /** Der Entwurf, zu dem der Workspace-Tab danach gehört (app-rahmen/93). */
  workspaceId?: string
  valid?: () => boolean
  onCommit?: () => void
}

/**
 * Die Felder, die ein Plan verlassen: was aus den montierten Anordnungen geht und, beim Schließen eines Tabs, jedes
 * seiner Felder, dessen Inhalt das Fenster verlässt, auch wenn der Tab gerade nicht montiert ist (app-rahmen/93).
 */
function leavingPlan(before: Frame, planned: Frame, steps: readonly Step[]): PaneId[] {
  const mounted = leavingOf(mountedLayoutsOf(before), mountedLayoutsOf(planned))
  const closed = steps.flatMap((step) => (step.type === 'close-tab' ? [step.tab] : []))
  if (!closed.length) return mounted
  return [...new Set([...mounted, ...closingOf(before, planned, closed)])]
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

/** Plant zusammengehörige Schritte und bestätigt Abgänge, bevor der Store den neuen Stand übernimmt. */
export function createViewTransitions({ frameNow, commit, guards, restored, moved }: NavigationHost) {
  /**
   * Der eine Weg, die Ansicht zu ändern. Mehrere Schritte gelten als ein
   * Wechsel: Der Verlauf sieht nur das Ergebnis, etwa „zurück zum Raster, dann
   * das Board“. Geht dabei ein Feld mit ungespeicherten Änderungen (Datei oder
   * Canvas), fragt erst sein Wächter; mit „Abbrechen“ bleibt alles (`false`).
   * Sonst wirkt der Wechsel sofort, noch vor dem Ende des Aufrufs.
   * `ask: false` für Wege, die von selbst geschehen (gelöschte Datei, beendete
   * Session, `/clear`): Sie fragen nicht.
   */
  function navigate(
    steps: NavigationStep | readonly NavigationStep[],
    how: { ask?: boolean; valid?: () => boolean } = {}
  ): Promise<boolean> {
    return navigateWithIntent(steps, how, how.ask !== false)
  }

  function navigateWithIntent(
    steps: NavigationStep | readonly NavigationStep[],
    how: { ask?: boolean; valid?: () => boolean },
    edited: boolean,
    pageChecked = false
  ): Promise<boolean> {
    if (how.valid?.() === false) return Promise.resolve(false)
    const list: readonly Step[] = Array.isArray(steps) ? steps : [steps as NavigationStep]
    const before = frameNow()
    const planned = list.reduce(advance, before)
    if (how.ask !== false && list.some(exactRestore)) {
      return confirmWorkspace(
        before,
        planned,
        () => {
          commit(planned, undefined, edited)
          restored()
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
    const leaving = leavingPlan(before, planned, list)
    if (how.ask === false || !guards.hasUnsaved(leaving)) {
      commit(planned, undefined, edited)
      if (list.some(({ type }) => type === 'restore')) restored()
      if (viewOf(before) !== viewOf(planned) && list.some(({ type }) => type === 'move')) moved()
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
    const previous = arrangementOf(before)
    const historyBefore = previous && shown.kind !== 'open' ? { kind: 'open' as const, layout: previous } : shown
    return confirmWorkspace(
      before,
      after,
      () => {
        options.onCommit?.()
        commit(after, { mode: options.history ?? 'record', before: historyBefore }, false)
        restored()
      },
      options.valid
    )
  }

  async function confirmWorkspace(
    before: Frame,
    after: Frame,
    accept: () => void,
    valid?: () => boolean
  ): Promise<boolean> {
    const current = (): boolean => sameFrame(before, frameNow()) && (valid?.() ?? true)
    const leaving = leavingOf(mountedLayoutsOf(before), mountedLayoutsOf(after))
    if (!current()) return false
    const answer = guards.confirmPage?.(viewOf(after))
    if (answer && (!(await answer) || !current())) return false
    if (guards.hasUnsaved(leaving) && !(await finishPanes(guards, leaving, current))) return false
    accept()
    return true
  }

  return { navigate, switchWorkspace }
}
