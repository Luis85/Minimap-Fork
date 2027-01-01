/**
 * Den Worktree verwerfen, den Minimap nur für einen Lauf an einem Commit anlegte (checks/05). Was die Schritte darin
 * hinterließen, etwa Abhängigkeiten und Protokolle, geht mit, darum `--force`: nur für einen eigenen Worktree auf dem
 * gemerkten Branch, und nie, solange eine Session oder Shell ihn hält. Sein Branch geht nur, wenn er noch auf dem
 * geprüften Commit steht; hat jemand darauf committet, bleibt er.
 */
import { checkUse, type WorktreeGuard } from './worktree-holds'
import { findWorktree, removeFolder, type CleanUpSources } from './worktree-cleanup'
import { completeListOf } from './worktree-list'
import type { WorktreeMemory } from './worktree-memory'

type Discarded = { ok: true } | { ok: false; reason: string; uncertain?: true }

export async function discardOfRun(
  root: string,
  { path, branch, commit }: { path: string; branch: string; commit: string },
  sources: CleanUpSources,
  memory: Pick<WorktreeMemory, 'isOwn' | 'markRemoved'>,
  guard: Pick<WorktreeGuard, 'holds'>
): Promise<Discarded> {
  const found = await findWorktree(root, path, sources)
  // Schon weg, etwa von Hand entfernt: Es bleibt nur der Branch.
  if ('reason' in found && found.reason !== 'unknown') return { ok: false, reason: found.reason }
  if (!('reason' in found)) {
    const { entry } = found
    if (entry.branch !== branch || !memory.isOwn(root, entry.path)) return { ok: false, reason: 'changed' }
    const check = checkUse(guard)
    // Schon hier: Der Löschschutz in `removeFolder` liest alle Akten, und dort zählt dieselbe Prüfung danach noch einmal.
    const busy = await check(entry.path)
    if (busy) return { ok: false, reason: busy }
    const removed = await removeFolder(root, entry, true, sources, check, true)
    if (!removed.ok) return removed
    memory.markRemoved(root, [entry.path])
  }
  // In einer Liste mit Lücken kann der Branch noch woanders ausgecheckt sein (worktree-management/36).
  if (await completeListOf(root, sources)) await sources.cli.deleteBranchAt(root, branch, commit)
  return { ok: true }
}
