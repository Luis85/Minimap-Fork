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
import { listOf, NOT_MAIN, worktreesAvailable } from './worktree-list'
import type { WorktreeMemory } from './worktree-memory'

/** Warum `ticketWorktree` keinen Ordner nennt, obwohl es einen geben kann. */
type TicketWorktreeReason = 'worktree-missing' | 'worktrees-unreadable' | 'git-unavailable'

/** Der Ordner, ein Grund oder nichts. */
type Found = string | { reason: TicketWorktreeReason } | undefined

interface TicketSources {
  cli: Pick<GitCli, 'listWorktrees' | 'version' | 'head'>
  files: WorktreeFiles
  platform: PathPlatform
  now?: () => number
}

/**
 * Der Ordner des Worktrees, der dem Ticket `ticket` (relativ zur Umgebung)
 * gehört; bei mehreren derselbe wie in der Warteschlange und im Dialog
 * „Session starten“ (`ticketWorktreeAmong`, Q48: einer mit Ordner, dann der
 * neueste). Wann Minimap einen zuerst sah, steht im Gedächtnis wie für den
 * Reiter „Worktrees“ (`seenSince`); einer, den noch keiner sah, zählt ab jetzt.
 * `worktree-missing`: Git führt ihn, sein Ordner fehlt; der Start legt dann
 * keinen zweiten an (always-on-agents Q77). `git-unavailable`: Git taugt hier
 * nicht für Worktrees (fehlt, kein Repository, nicht der Hauptordner).
 * `worktrees-unreadable`: Es taugt, antwortete aber gerade nicht lesbar, oder es
 * verschweigt einen Worktree und keiner in der Liste gehört dem Ticket
 * (worktree-management/36). Beides zählt nie als „keiner“, damit kein zweiter
 * Worktree entsteht und ein Fehlstart nicht wegfällt (Q84). `undefined`: Git
 * nennt keinen, oder der Pfad ist kein Ticket. Nie eine Ausnahme.
 */
export async function ticketWorktree(
  environmentPath: string,
  ticket: string,
  sources: TicketSources,
  memory: Pick<WorktreeMemory, 'recall' | 'seenSince'>
): Promise<Found> {
  const location = ticketLocation(ticket)
  if (!location) return undefined
  const look = () => lookFor(environmentPath, location, sources, memory)
  const found = await look()
  if (found !== 'incomplete') return found
  // Eben kann ein anderer Start einen Worktree angelegt haben: Den nennt schon die nächste Liste.
  const again = await look()
  return again === 'incomplete' ? { reason: 'worktrees-unreadable' } : again
}

/** Ein Blick; `incomplete`: Keiner in der Liste gehört dem Ticket, aber Git nannte nicht jeden. */
async function lookFor(
  environmentPath: string,
  location: NonNullable<ReturnType<typeof ticketLocation>>,
  sources: TicketSources,
  memory: Pick<WorktreeMemory, 'recall' | 'seenSince'>
): Promise<Found | 'incomplete'> {
  const list = await listOf(environmentPath, sources)
  if (list === NOT_MAIN) return { reason: 'git-unavailable' }
  if (!list)
    return {
      reason:
        (await worktreesAvailable(environmentPath, sources)) === false ? 'git-unavailable' : 'worktrees-unreadable'
    }
  const since = memory.seenSince(
    environmentPath,
    list.linked.map(({ path }) => path),
    (sources.now ?? Date.now)()
  )
  const owned = await Promise.all(
    list.linked.flatMap(({ path, branch }, at) => {
      const owner = memory.recall(environmentPath, path, branch).owner ?? ownerOfBranch(branch)
      if (owner === undefined) return []
      return [
        sources.files.kind(path).then((kind) => ({
          path,
          owner,
          since: since[at]!,
          state: kind === 'directory' ? null : { kind: 'missing' as const }
        }))
      ]
    })
  )
  const chosen = ticketWorktreeAmong(owned, location)
  if (!chosen) return (await list.complete()) ? undefined : 'incomplete'
  return chosen.state === null ? chosen.path : { reason: 'worktree-missing' }
}
