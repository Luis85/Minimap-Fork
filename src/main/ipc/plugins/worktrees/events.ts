/**
 * `worktrees.added` und `worktrees.removed` (architecture/127): Die Erweiterung vergleicht je Umgebung die Liste, die
 * die Wächter des Kerns melden (`viewsOf`, `onViewsChanged` aus `main/git/worktree-watch.ts`), mit der vorigen,
 * nach dem Ordner des Worktrees. So melden sie auch Worktrees, die ein Terminal oder ein Agent anlegte.
 *
 * Die erste Liste einer Umgebung ist der Stand, keine Meldung. Beobachtet kein Fenster mehr (`hasViews` falsch),
 * vergisst sie ihn: Ohne Wächter weiß niemand, was geschah; der nächste Wächter setzt einen neuen Stand. Ein
 * Wechsel des Branches im Worktree ist weder `added` noch `removed`; der Branch steht so in der Meldung, wie die
 * Liste ihn zuletzt nannte, `''` ohne Branch.
 */
import type * as v from 'valibot'
import type { AbsolutePath } from '../../../../shared/brands'
import type { worktreesPlugin } from '../../../../shared/plugins/worktrees'
import type { worktreeBranch } from '../../../../shared/plugins/worktrees/events'
import type { Worktrees } from '../../../git'
import type { PluginScope } from '../define'

/** Was die Ereignisse von den Worktrees des Kerns lesen. */
export type WorktreeLists = Pick<Worktrees, 'viewsOf' | 'hasViews' | 'onViewsChanged'>

type Branch = v.InferOutput<typeof worktreeBranch>

/** Je Ordner eines Worktrees sein Branch. */
type Listed = ReadonlyMap<string, Branch>

export function createWorktreeEvents(worktrees: WorktreeLists, scope: PluginScope<typeof worktreesPlugin>) {
  /** Der zuletzt gesehene Stand je Umgebung. */
  const known = new Map<string, Listed>()
  const listOf = (environment: string): Listed =>
    new Map(worktrees.viewsOf(environment).map((view) => [view.path, (view.branch ?? '') as Branch]))

  function changed(environmentPath: string): void {
    if (!worktrees.hasViews(environmentPath)) {
      known.delete(environmentPath)
      return
    }
    const before = known.get(environmentPath)
    const now = listOf(environmentPath)
    known.set(environmentPath, now)
    if (!before) return
    const environment = environmentPath as AbsolutePath
    for (const [path, branch] of now)
      if (!before.has(path)) scope.publish('worktrees.added', { environment, worktree: path as AbsolutePath, branch })
    for (const [path, branch] of before)
      if (!now.has(path)) scope.publish('worktrees.removed', { environment, worktree: path as AbsolutePath, branch })
  }

  scope.own(worktrees.onViewsChanged(changed))
  return {
    /**
     * Ein Ordner ist offen (`environmentOpened`, beim Einschalten für jeden schon offenen): Melden seine Wächter
     * schon, gilt ihre Liste als Stand. Sonst ginge nach dem Einschalten die erste Änderung als Stand verloren.
     */
    seed(environmentPath: string): void {
      if (!known.has(environmentPath) && worktrees.hasViews(environmentPath))
        known.set(environmentPath, listOf(environmentPath))
    }
  }
}
