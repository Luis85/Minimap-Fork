/** Zählt das Board für das Backlog am Handy aus (remote-control/325) und merkt sich nur das Ergebnis, nicht die Tickets. */
import type { SessionId } from '../../../shared/brands'
import { shortMemory } from '../../../shared/util/short-memory'
import { columnOf, isBuiltColumn } from '../../../shared/workflow/board'
import { unlistedEpicIds } from '../../../shared/workflow/epics'
import type { WorkflowConfig, WorkflowSnapshot } from '../../../shared/workflow/model'
import { priorityOrder } from '../../../shared/workflow/priority'
import type { BacklogBoard, BacklogFeatures } from '../../ports/backlog-features'
import { workflowConfigOf } from '../../workflow'
import type { WorkflowParts } from './workflow'

/** Die Handyseite fragt alle 15 Sekunden; eine Zahl offener Tickets darf älter sein (313). */
const FRESH_MS = 60_000

function counted({ tickets, features }: WorkflowSnapshot, config: WorkflowConfig): BacklogBoard {
  const found = new Map(features.map(({ id, sessions }) => [id, { open: 0, sessions: new Set<SessionId>(sessions) }]))
  for (const ticket of tickets) {
    const own = found.get(ticket.feature)
    if (!own) continue
    if (!isBuiltColumn(columnOf(ticket, config), config)) own.open++
    for (const session of ticket.sessions) own.sessions.add(session)
  }
  return {
    epics: [
      ...config.epics.map(({ id, title }) => ({ id, title })),
      ...unlistedEpicIds(features, config.epics).map((id) => ({ id, title: id }))
    ],
    // „Ohne Feature“ ist keines: Was dort liegt, steht nur unter „Arbeit“.
    features: priorityOrder(features, config).flatMap(({ id, title, epic, sunset, withoutFeature }) =>
      withoutFeature
        ? []
        : [{ id, title, ...(epic && { epic }), ...(sunset && { sunset: true as const }), ...found.get(id)! }]
    )
  }
}

export function backlogFeatures(
  parts: Pick<WorkflowParts, 'board' | 'boardConfig' | 'files'>,
  now: () => number
): BacklogFeatures {
  const memory = shortMemory<BacklogBoard>(() => FRESH_MS, now)
  return {
    read: (root) =>
      memory(root, async () => {
        const config = await workflowConfigOf(parts, root)
        return counted(await parts.board.read(root, config.root), config)
      })
  }
}
