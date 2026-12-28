/**
 * „Vorbereiten“ an einem Worktree als Lauf der Umgebung (git/11, worktree-management/20): unter einer Kennung vom Kern
 * gestartet, beobachtet und abgebrochen, gleich von welchem Aufrufer und ohne Fenster. Je Worktree läuft höchstens eine
 * (`createPrepareAgain`). Endet die Umgebung, bricht sie ab, samt dem Befehl, der gerade läuft.
 */
import type { AbsolutePath } from '../../shared/brands'
import type { PrepareAgainAnswer } from '../../shared/git/worktree-preparation'
import type { PathPlatform } from '../../shared/path-containment'
import type { Disposable } from '../ports/disposable'
import type { PrepareAgain, WorktreeActivity } from '../ports/git-worktrees'
import { createEnvironmentRuns } from './environment-runs'

type PreparationStep = 'copying' | 'setup'

interface PreparationRunParts {
  prepareAgain: Pick<PrepareAgain, 'run'>
  /** Was einen Worktree hält. */
  activity: WorktreeActivity
  /** Darf eine Vorbereitung in `folder` Befehle aus dem Repo ausführen (Q34)? Mit `provider` für dessen Chat. */
  allowed?: ((environment: string, folder: string, provider?: string) => boolean) | undefined
  platform: PathPlatform
}

interface PreparationRequest {
  /** Die gerade zugelassenen Befehle (Q34); mit ihnen laufen nur noch diese. */
  approved?: readonly string[] | undefined
  /** Für den Chat dieses Anbieters im Worktree mit diesem Branch. */
  chat?: { providerId: string; branch: string } | undefined
}

interface Preparation {
  cancel(): void
  steps: PreparationStep[]
  listeners: Set<(step: PreparationStep) => void>
}

export function createPreparationRuns({ prepareAgain, activity, allowed, platform }: PreparationRunParts) {
  const runs = createEnvironmentRuns<Preparation>(platform)
  return {
    /** Bereitet den Worktree `path` der Umgebung vor. */
    start(environment: AbsolutePath, path: string, { approved, chat }: PreparationRequest = {}) {
      const controller = new AbortController()
      const steps: PreparationStep[] = []
      const listeners: Preparation['listeners'] = new Set()
      const { id, ended } = runs.add(environment, { cancel: () => controller.abort(), steps, listeners })
      const permitted = (folder: string) =>
        folder === path && (allowed?.(environment, folder, chat?.providerId) ?? !chat)
      const done: Promise<PrepareAgainAnswer> = permitted(path)
        ? prepareAgain.run(environment, path, activity, {
            ...{ approved, permitted, branch: chat?.branch, signal: controller.signal },
            phase(step) {
              steps.push(step)
              for (const listener of [...listeners]) listener(step)
            }
          })
        : Promise.resolve({ ok: false, reason: 'denied' })
      return { id, done: done.finally(ended) }
    },
    /** Die Schritte einer laufenden Vorbereitung: welche schon begannen und jeder weitere. */
    follow(
      environment: AbsolutePath,
      id: string,
      listener: (step: PreparationStep) => void
    ): (Disposable & { steps: readonly PreparationStep[] }) | undefined {
      const run = runs.of(environment, id)
      if (!run) return undefined
      run.listeners.add(listener)
      return { steps: [...run.steps], dispose: () => void run.listeners.delete(listener) }
    },
    cancel: (environment: AbsolutePath, id: string): void => runs.of(environment, id)?.cancel(),
    /** Die Umgebung endet, und mit ihr jede Vorbereitung darin. */
    environmentClosed: (environment: AbsolutePath): void => runs.cancelAll(environment),
    dispose: (): void => runs.cancelAll()
  }
}

export type PreparationRuns = ReturnType<typeof createPreparationRuns>
