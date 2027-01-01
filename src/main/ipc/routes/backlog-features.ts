/** Zählt das Board für das Backlog am Handy aus (remote-control/325) und merkt sich nur das Ergebnis, nicht die Tickets. */
import type { SessionId } from '../../../shared/brands'
import { shortMemory } from '../../../shared/util/short-memory'
import { columnOf, isReviewColumn } from '../../../shared/workflow/board'
import { unlistedEpicIds } from '../../../shared/workflow/epics'
import type { Ticket, WorkflowConfig, WorkflowSnapshot } from '../../../shared/workflow/model'
import { priorityOrder } from '../../../shared/workflow/priority'
import type { BacklogBoard, BacklogFeatures, FeatureTickets } from '../../ports/backlog-features'
import { backlogRanking, revisedConfig } from '../../workflow'

/** Die Handyseite fragt alle 15 Sekunden; eine Zahl offener Tickets darf älter sein (313). */
const FRESH_MS = 60_000

/**
 * Wo ein Ticket zählt; ein geschlossenes nirgends. `stage` geht dem Status vor: Was schon in der Prüfspalte liegt, wartet
 * nicht mehr darauf, dass ein Mensch es baut (326).
 */
function groupOf(ticket: Ticket, config: WorkflowConfig): keyof FeatureTickets | undefined {
  const column = columnOf(ticket, config)
  if (column === config.mapping.resolved) return undefined
  if (ticket.status === 'needs-info') return 'human'
  const placed = isReviewColumn(ticket.stage, config)
  if (ticket.status === 'ready-for-human' && !placed) return 'human'
  return isReviewColumn(column, config) ? 'built' : 'open'
}

function counted({ tickets, features }: WorkflowSnapshot, config: WorkflowConfig): Omit<BacklogBoard, 'revision'> {
  const found = new Map(
    features.map(({ id, sessions }) => [
      id,
      { tickets: { open: 0, built: 0, human: 0 }, sessions: new Set<SessionId>(sessions) }
    ])
  )
  for (const ticket of tickets) {
    const own = found.get(ticket.feature)
    if (!own) continue
    const group = groupOf(ticket, config)
    if (group) own.tickets[group]++
    for (const session of ticket.sessions) own.sessions.add(session)
  }
  return {
    epics: [
      ...config.epics.map(({ id, title }) => ({ id, title })),
      ...unlistedEpicIds(features, config.epics).map((id) => ({ id, title: id, fixed: true as const }))
    ],
    // „Ohne Feature“ ist keines: Was dort liegt, steht nur unter „Arbeit“.
    features: priorityOrder(features, config).flatMap(({ id, title, description, epic, sunset, withoutFeature }) =>
      withoutFeature
        ? []
        : [
            {
              ...{ id, title, ...found.get(id)! },
              ...(description && { text: description }),
              ...(epic && { epic }),
              ...(sunset && { sunset: true as const })
            }
          ]
    )
  }
}

export function backlogFeatures(parts: Parameters<typeof backlogRanking>[0], now: () => number): BacklogFeatures {
  const readAfresh = () => shortMemory<BacklogBoard>(() => FRESH_MS, now)
  let memory = readAfresh()
  const rank = backlogRanking(parts)
  return {
    read: (root) =>
      memory(root, async () => {
        const { config, revision } = await revisedConfig(parts, root)
        // Das Handy fragt immer wieder; unberührte Worktrees liest niemand noch einmal (remote-control/313).
        const board = await parts.board.read(root, config.root, undefined, { follows: true })
        return { ...counted(board, config), revision }
      }),
    async rank(root, order, authorized) {
      const done = await rank(root, order, authorized)
      // Auch nach einer Ablehnung: Dann war der Stand, den das Handy kennt, zu alt.
      memory = readAfresh()
      return done
    }
  }
}
