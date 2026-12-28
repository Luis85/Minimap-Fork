/**
 * Was an einem Ticket einer Session verschlossen bleibt (agenten-zugriff/65, M2-74): Der Nutzer sieht das Ticket am Board
 * und startet daran, aber Titel und Text einer Datei in Minimaps Datenordner gehen in keinen Auftrag, ebenso wenig die
 * einer Datei, die er in die Liste der Zugangsdaten aufnahm (agenten-zugriff/73).
 */
import { join } from 'node:path'
import { CREDENTIAL_FILE } from '../../shared/credential-files'
import type { Refused } from '../../shared/file-problem'
import type { AbsolutePath, EntryPath } from '../../shared/brands'
import { isOwner } from '../../shared/agent-api/caller'
import { featureFolderOf, listedPath } from '../../shared/workflow/paths'
import { RECIPIENT } from '../ports/data-folder'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { ServiceViewer } from '../ports/environment-services'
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
  const isClosed = async (base: string, path: string) =>
    (await rule.closed(path, RECIPIENT)) ||
    (await rule.closed(path, RECIPIENT, { follow: false })) ||
    rule.credentials(path, RECIPIENT, { projects: [base] })
  const copy = await copyOfTicket(state, files, environmentPath, ticket)
  const bases = copy === undefined ? [environmentPath] : [environmentPath, copy]
  const anyClosed = async (entry: string) =>
    (await Promise.all(bases.map((base) => isClosed(base, join(base, entry))))).includes(true)
  if (await anyClosed(ticket)) return 'ticket'
  return (await anyClosed(`${featureFolderOf(ticket)}/spec.md`)) ? 'feature' : null
}

/** Der Grund, mit dem ein Dienst zu einem Ticket nichts sagt; der Name in der Liste geht vor, denn ihn kennt der Aufrufer. */
export type TicketRefusal = Refused<'outside-scope' | typeof CREDENTIAL_FILE>

/**
 * Warum dieser Aufrufer nichts zu dem Ticket erfährt: Es liegt in Minimaps Datenordner oder steht in der Liste der
 * Zugangsdaten. Der Besitzer sieht jedes. Für Dienste, die etwas aus dem Profil zu einem Ticket lesen oder schreiben
 * (workflow-board/79, 82).
 */
export async function ticketRefusal(
  viewer: ServiceViewer,
  state: Pick<BoardState, 'worktreesOf'>,
  files: EnvironmentFiles,
  environment: AbsolutePath,
  ticket: string
): Promise<TicketRefusal | undefined> {
  if (isOwner(viewer)) return undefined
  const entry = listedPath(ticket)
  // Was kein Eintrag der Umgebung ist, hat auch nichts gespeichert; die Frage selbst nennt dann den Grund.
  if (entry === undefined || (await closedTicketPart(state, files, environment, entry)) !== 'ticket') return undefined
  const isListed = files.dataFolder?.credentialNames(viewer, { folder: environment, projects: [environment] })
  return { reason: isListed?.(entry) ? CREDENTIAL_FILE : 'outside-scope' }
}
