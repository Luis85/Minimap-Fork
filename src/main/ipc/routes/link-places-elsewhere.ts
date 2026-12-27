/**
 * Ob ein Ticket, Feature oder Epic erst in einem Worktree des Projekts steht (remote-control/264): Verknüpfen lässt es
 * sich nach dem Merge. Gelesen werden nur Worktrees desselben Repositorys.
 */
import type { AbsolutePath } from '../../../shared/brands'
import type { LinkRef } from '../../../shared/sessions/chat-links'
import { relativePath } from '../../../shared/workflow/paths'
import { workflowConfigOf } from '../../workflow'
import type { PlaceParts } from './link-places'

type Parts = Pick<PlaceParts, 'boardConfig' | 'files'>

/** `tickets`: der Ordner der Tickets, ab dem Projekt. */
async function stands(parts: Parts, folder: AbsolutePath, tickets: string, { kind, id }: LinkRef): Promise<boolean> {
  if (kind === 'epic') return (await workflowConfigOf(parts, folder)).epics.some((epic) => epic.id === id)
  const [area = '', number, ...more] = id.split('/')
  if (!area || more.length || (kind === 'ticket') !== (number !== undefined)) return false
  const entry = relativePath([tickets, area, ...(kind === 'ticket' ? ['issues'] : [])].join('/'))
  const found = entry && (await parts.files.list(folder, entry))
  if (!found || 'reason' in found) return false
  return kind === 'feature' || found.some(({ name }) => name.startsWith(`${number}-`) && name.endsWith('.md'))
}

export async function onlyInWorktree(
  parts: Parts,
  folders: readonly AbsolutePath[],
  tickets: string,
  target: LinkRef
): Promise<boolean> {
  if (!['ticket', 'feature', 'epic'].includes(target.kind)) return false
  for (const folder of folders) if (await stands(parts, folder, tickets, target)) return true
  return false
}
