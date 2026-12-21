/**
 * Haupt-Teil der Kern-Erweiterung Worktrees (erweiterungen/08, nur die Verwaltung): Er meldet den Bereich
 * `worktrees` mit den alten Kanälen an. Die Worktrees der Umgebungen (`parts.worktrees`) und was sie hält
 * (`worktreeHolds`, mit einer laufenden Vorbereitung, geteilt mit der Erweiterung Git) bleiben Dienste des Kerns:
 * Sessions und Autopilot legen Worktrees auch ohne die Erweiterung an. Sie startet nach Git (`uses` in den Daten).
 * Abgeschaltet enden ihre Routen.
 *
 * `worktrees.added` und `worktrees.removed` (architecture/127) entstehen in `./events.ts` aus der Liste der Wächter
 * des Kerns; abgeschaltet hört sie nicht zu und meldet nichts.
 */
import { worktreesWithContract } from '../../../../shared/plugins/worktrees/contract'
import { routeWorktrees, type WorktreeManagementParts } from '../../routes/worktrees'
import { defineMainPlugin } from '../define'
import { createWorktreeEvents, type WorktreeGitFiles, type WorktreeLists } from './events'

/** Was der Teil aus dem Zusammenbau braucht; `routeAll` prüft beim Übersetzen, dass es da ist. */
interface WorktreesParts {
  worktrees: WorktreeManagementParts['worktrees'] & WorktreeLists
  /** Ob der Ordner der Umgebung da ist. */
  gitFiles: WorktreeGitFiles['files']
  /** Die Kennung eines Worktrees, für `worktrees.*` (wie `git.*`), aus dem Port `Git` (architecture/134). */
  git: { checkout: WorktreeGitFiles['checkout'] }
  registry: WorktreeManagementParts['registry']
  system: { shell: WorktreeManagementParts['shell'] }
  /** Was Worktrees hält, geteilt mit dem Bereich Git der Erweiterung Git (architecture/130). */
  worktreeHolds: { held: WorktreeManagementParts['held'] }
}

export const worktreesMain = defineMainPlugin(worktreesWithContract, {
  provides: (parts: WorktreesParts, _used, scope) =>
    createWorktreeEvents(
      parts.worktrees,
      { files: parts.gitFiles, checkout: { idOfWorktree: (...args) => parts.git.checkout.idOfWorktree(...args) } },
      scope
    ),
  routes: (router, parts: WorktreesParts) => ({
    worktrees: routeWorktrees(router, {
      worktrees: parts.worktrees,
      registry: parts.registry,
      shell: parts.system.shell,
      held: parts.worktreeHolds.held
    })
  }),
  contributes: ({ provided }) => ({
    environmentOpened(root) {
      provided.seed(root)
      return { dispose: () => undefined }
    }
  })
})
