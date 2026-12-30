/**
 * Anfragen des Bereichs Git; die Verwaltung der Worktrees meldet die Kern-Erweiterung Worktrees an (erweiterungen/08). Was
 * nur liest oder zeigt, steht in `git-look-ups.ts` und fragt seine Operation am Tor (git/12, git/13).
 */
import { git } from '../../../../../shared/contract/git'
import type { AbsolutePath } from '../../../../../shared/brands'
import type { PreparationRuns, SetupApprovals, Worktrees } from '../../../../git'
import type { WindowConnection } from '../../../../ports/connection'
import { publish } from '../../../../page/publish'
import type { WorktreeHoldChecks } from '../../../routes/worktree-holds'
import type { ShellHost } from '../../../../ports/host-shell'
import type { WindowRegistry } from '../../../../ports/window-registry'
import type { ReviewProfile } from '../../../../ports/review-profile'
import type { AppRouter } from '../../../sender'
import { gitLookUps, type GitLookUpParts } from './git-look-ups'
import type { Disposable } from '../../../../ports/disposable'

/** Was die Anfragen zu den Worktrees brauchen (worktree-management/08, 09, 16, 17, 20, 30). */
export interface WorktreeRouteParts {
  reviewProfile: ReviewProfile
  registry: Pick<WindowRegistry, 'environmentOf'>
  /** Was die Einträge, die nur lesen, dazu brauchen: ihre Operationen am Tor (git/12). */
  lookUps: Omit<GitLookUpParts, 'reviews'>
  /** Die Vorbereitungen je Umgebung (git/11), geteilt mit jedem anderen Aufrufer. */
  preparations: Pick<PreparationRuns, 'start' | 'follow' | 'cancel'>
  worktrees: Pick<Worktrees, 'fileIn' | 'discardIncomplete'>
  /**
   * Was Worktrees hält (`worktreeHoldChecks`), geteilt mit der Erweiterung Worktrees (erweiterungen/08): Aufräumen dort und
   * Verwerfen hier warten auf eine Vorbereitung. Der Zusammenbau gibt eine Instanz an beide.
   */
  holds: Pick<WorktreeHoldChecks, 'held'>
  shell: Pick<ShellHost, 'openPath'>
  /** Die Zustimmungen zur Vorbereitung je Ordner (Q34), zum Entziehen (worktree-management/19). */
  approvals: Pick<SetupApprovals, 'revoke'>
}

export function routeGit(
  router: AppRouter,
  { reviewProfile, registry, lookUps, worktrees, holds, shell, approvals, preparations }: WorktreeRouteParts
): Disposable {
  const { held } = holds
  /** Je Anfrage eines Fensters die Vorbereitung, die es startete: für „Abbrechen“. */
  const started = new Map<string, { environment: AbsolutePath; id: string }>()
  const asked = (sender: WindowConnection, requestId: number) => `${sender.id}:${requestId}`
  const reviews = reviewProfile.files
  return router.area(git, {
    ...gitLookUps({ ...lookUps, reviews }),
    saveFileReview: (change, sender) => {
      const root = registry.environmentOf(sender)?.path
      return !!root && reviews.save(root, change)
    },
    // Nur eine Datei in einem Worktree, den das Fenster kennt, die kein Programm startet; welcher Pfad, bestimmt der Hauptprozess.
    openWorktreeFile: async ({ path, file }, sender) => {
      const environment = registry.environmentOf(sender)
      const target = environment && (await worktrees.fileIn(environment.path, path, file))
      if (!target) return { ok: false, reason: 'unknown' }
      return (await shell.openPath(target)) === null ? { ok: true } : { ok: false, reason: 'failed' }
    },
    discardIncomplete: async ({ path }, sender) => {
      const environment = registry.environmentOf(sender)
      return environment ? worktrees.discardIncomplete(environment.path, path, held) : { ok: false, reason: 'unknown' }
    },
    prepareWorktree: async ({ path, requestId, approved, chat }, sender) => {
      const environment = registry.environmentOf(sender)?.path
      if (!environment) return { ok: false, reason: 'unknown' }
      const { id, done } = preparations.start(environment, path, { approved, chat })
      const tell = (phase: 'copying' | 'setup') => publish(sender, git.preparation, { requestId, phase })
      const following = preparations.follow(environment, id, tell)
      following?.steps.forEach(tell)
      const key = asked(sender, requestId)
      started.set(key, { environment, id })
      try {
        return await done
      } finally {
        following?.dispose()
        if (started.get(key)?.id === id) started.delete(key)
      }
    },
    cancelPreparation: async ({ requestId }, sender) => {
      const run = started.get(asked(sender, requestId))
      if (run) preparations.cancel(run.environment, run.id)
    },
    revokeSetupApproval: async (_input, sender) => {
      const environment = registry.environmentOf(sender)
      return { ok: environment ? approvals.revoke(environment.path) : false }
    }
  })
}
