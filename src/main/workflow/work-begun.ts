/**
 * Hat die Arbeit an einem Ticket schon begonnen? Danach hält nur noch der Mensch den Auftrag fest (workflow-board/82):
 * Ob eine geänderte Datei außerhalb des Auftrags angenommen ist, entscheidet er allein (E318), und ein Agent schriebe ihren
 * Pfad sonst ins Ticket und hielte es danach als Auftrag fest.
 *
 * Gefragt wird Git selbst, in jedem Worktree, der dem Ticket gehört oder gehören kann: in dem seiner Sessions, dem mit der
 * geltenden Fassung, denen seines Features und denen, die niemandem gehören. Wer die Session vom Ticket löst oder das
 * Ticket darin ändert, macht einen davon zu seinem oder nimmt ihn weg. Nur der Worktree eines anderen Tickets oder Features
 * zählt nicht. Ohne Worktree gibt es keine Änderungen, die jemand dem Ticket zuordnen könnte.
 */
import type { AbsolutePath } from '../../shared/brands'
import { withoutReviewArtifacts } from '../../shared/git/review-artifacts'
import { ticketWorktrees } from '../../shared/git/ticket-changes'
import { sameFeature } from '../../shared/git/worktree-preselect'
import { sessionLookup } from '../../shared/workflow/board'
import type { Ticket } from '../../shared/workflow/model'
import type { BoardState } from './board'
import type { ReturnSources } from './review-parts'

/** `undefined`: Die Worktrees oder ihre Änderungen lassen sich gerade nicht lesen. */
export async function workBegun(
  sources: Pick<ReturnSources, 'trees' | 'sessions'> | undefined,
  state: Pick<BoardState, 'worktreesKnown'>,
  environment: AbsolutePath,
  ticket: Ticket
): Promise<boolean | undefined> {
  if (!sources || state.worktreesKnown?.(environment) === false) return undefined
  const views = sources.trees.viewsOf(environment)
  // Verschweigt Git einen Worktree oder die ganze Liste, kann darin die Arbeit am Ticket liegen (worktree-management/36).
  const linked = await sources.trees.everyLinkedFolder(environment)
  if (!linked) return undefined
  // Gerade angelegt und noch nicht angesehen: Niemand weiß, wem er gehört.
  const seen = new Set(views.map(({ path }) => path))
  if (linked.some((path) => !seen.has(path))) return undefined
  const own = ticketWorktrees(ticket, views, sessionLookup(await sources.sessions(environment)))
  const open = views.filter(
    ({ owner, state: shown }) =>
      (owner.kind === 'none' || (owner.kind === 'feature' && sameFeature(owner.feature, ticket.feature))) &&
      shown?.kind !== 'merged' &&
      shown?.kind !== 'missing'
  )
  let unsure = false
  for (const { path } of new Set([...own, ...open])) {
    const read = await sources.trees.details(environment, path)
    // Ein nur geändertes, nicht committetes Ticket ist noch keine Arbeit daran.
    const { files, uncommitted } = read.ok
      ? withoutReviewArtifacts(read, ticket.path)
      : { files: null, uncommitted: null }
    if (files?.length || uncommitted?.length) return true
    unsure ||= !files || !uncommitted
  }
  return unsure ? undefined : false
}
