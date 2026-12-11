/**
 * Der Worktree eines Tickets für den Start ohne Klick (always-on-agents/03, Spec
 * Q12, Q24): Hat das Ticket schon einen, startet die Session darin. Aus einem
 * frischen `git worktree list` im Hauptordner (ADR 0016), nicht aus dem, was
 * die Beobachter zuletzt meldeten: Der Anspruch muss auch nach einem Neustart
 * und ohne Blick in den Reiter „Worktrees“ gelten. Der Besitzer kommt wie dort
 * aus dem Gedächtnis, sonst aus dem Branch; nur ein Worktree des Tickets
 * zählt, nicht der seines Features.
 */
import { ticketWorktreeAmong } from '../../shared/git/worktree-preselect'
import { ownerOfBranch } from '../../shared/git/worktrees'
import { ticketLocation } from '../../shared/workflow/markdown'
import type { PathPlatform } from '../../shared/path-containment'
import type { GitCli } from '../ports/git-cli'
import type { WorktreeFiles } from '../ports/git-files'
import { listOf } from './worktree-list'
import type { WorktreeMemory } from './worktree-memory'

/**
 * Der Ordner des Worktrees, der dem Ticket `ticket` (relativ zur Umgebung)
 * gehört; bei mehreren derselbe wie in der Warteschlange (`ticketWorktreeAmong`:
 * einer mit Ordner, dann nach Name). `undefined`: keiner, sein Ordner fehlt,
 * oder Git sagt nichts Lesbares. Nie eine Ausnahme.
 */
export async function ticketWorktree(
  environmentPath: string,
  ticket: string,
  sources: { cli: Pick<GitCli, 'listWorktrees'>; files: WorktreeFiles; platform: PathPlatform },
  memory: Pick<WorktreeMemory, 'recall'>
): Promise<string | undefined> {
  const location = ticketLocation(ticket)
  if (!location) return undefined
  const list = await listOf(environmentPath, sources)
  if (typeof list !== 'object') return undefined
  const owned = await Promise.all(
    list.linked.flatMap(({ path, branch }) => {
      const owner = memory.recall(environmentPath, path, branch).owner ?? ownerOfBranch(branch)
      if (owner === undefined) return []
      return [
        sources.files.kind(path).then((kind) => ({
          path,
          owner,
          state: kind === 'directory' ? null : { kind: 'missing' as const }
        }))
      ]
    })
  )
  const chosen = ticketWorktreeAmong(owned, location)
  return chosen && chosen.state === null ? chosen.path : undefined
}
