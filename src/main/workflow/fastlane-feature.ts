/**
 * Ob ein Feature Vorrang hat (workflows/88): Es ist als Fastlane markiert, und noch nicht alle seine Tickets stehen in der
 * Prüfspalte (Entscheidung 23). Ein geschlossenes, archiviertes oder verworfenes zählt wie eines darin: Daran baut niemand
 * mehr.
 */
import type { AbsolutePath } from '../../shared/brands'
import { columnOf, isOpenWork, isReviewColumn } from '../../shared/workflow/board'
import { featureInfo, ticketLocation } from '../../shared/workflow/markdown'
import type { Ticket, WorkflowConfig } from '../../shared/workflow/model'
import { relativePath } from '../../shared/workflow/paths'
import type { BoardConfig } from '../ports/board-config'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { Board } from './board'
import { workflowConfigOf } from './follow'

interface Parts {
  files: EnvironmentFiles
  boardConfig: BoardConfig
  board?: Pick<Board, 'read'> | undefined
}

const unfinished = (ticket: Ticket, config: WorkflowConfig) =>
  isOpenWork(ticket) && !isReviewColumn(columnOf(ticket, config), config)

/** `undefined`: Die `spec.md` oder ein Ticket ist gerade nicht lesbar. Das Board liest es nur für ein markiertes Feature. */
export async function fastlaneFeature(
  parts: Parts,
  environment: AbsolutePath,
  ticket: string
): Promise<boolean | undefined> {
  const feature = ticketLocation(ticket)?.feature
  if (feature === undefined) return false
  const folder = ticket.split('/').slice(0, -2).join('/')
  const path = relativePath(`${folder}/spec.md`)
  if (path === undefined) return false
  const spec = await parts.files.readText(environment, path)
  if ('reason' in spec) return spec.reason === 'missing' ? false : undefined
  if (!featureInfo(feature, spec.text).fastlane) return false
  const config = await workflowConfigOf(parts, environment)
  const board = await parts.board?.read(environment, config.root)
  if (!board || board.problem) return undefined
  const own = board.tickets.filter((one) => one.feature === feature)
  if (own.some((one) => unfinished(one, config))) return true
  return board.unreadable.some((entry) => entry.startsWith(`${folder}/`)) ? undefined : false
}
