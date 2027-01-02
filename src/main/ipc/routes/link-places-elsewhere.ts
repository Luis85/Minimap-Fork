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

/** Je Ziel, ob einer der Worktrees es hat. */
export async function onlyInWorktree(
  parts: Parts,
  folders: readonly AbsolutePath[],
  tickets: string,
  targets: readonly LinkRef[]
): Promise<boolean[]> {
  const found: boolean[] = []
  for (const target of targets) {
    let there = false
    if (['ticket', 'feature', 'epic'].includes(target.kind))
      for (const folder of folders) there ||= await stands(parts, folder, tickets, target)
    found.push(there)
  }
  return found
}
