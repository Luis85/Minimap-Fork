/**
 * Was an einem Ticket einer Session verschlossen bleibt (agenten-zugriff/65, M2-74): Der Nutzer sieht das Ticket am Board
 * und startet daran, aber Titel und Text einer Datei in Minimaps Datenordner gehen in keinen Auftrag.
 */
import { join } from 'node:path'
import type { AbsolutePath, EntryPath } from '../../shared/brands'
import { featureFolderOf } from '../../shared/workflow/paths'
import { RECIPIENT } from '../ports/data-folder'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { BoardState } from './board'
import { copyOfTicket } from './worktree-board'

/** `ticket`: die Datei selbst, im Hauptordner oder in dem Worktree, dessen Fassung gilt; `feature`: nur `spec.md`. */
export async function closedTicketPart(
  state: Pick<BoardState, 'worktreesOf'>,
  files: EnvironmentFiles,
  environmentPath: AbsolutePath,
  ticket: EntryPath
): Promise<'ticket' | 'feature' | null> {
  const rule = files.dataFolder
  if (!rule) return null
  const isClosed = async (path: string) =>
    (await rule.closed(path, RECIPIENT)) || rule.closed(path, RECIPIENT, { follow: false })
  const copy = await copyOfTicket(state, files, environmentPath, ticket)
  const bases = copy === undefined ? [environmentPath] : [environmentPath, copy]
  const anyClosed = async (entry: string) =>
    (await Promise.all(bases.map((base) => isClosed(join(base, entry))))).includes(true)
  if (await anyClosed(ticket)) return 'ticket'
  return (await anyClosed(`${featureFolderOf(ticket)}/spec.md`)) ? 'feature' : null
}
