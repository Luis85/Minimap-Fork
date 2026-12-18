/**
 * Fakten aus dem Board für einen Arbeitsstand (M15, Ticket 62; D09, D32). Grundlage ist der Stand,
 * den das Board ohnehin liest (`WorkflowSnapshot`); es gibt keine eigene Abfrage. Gelesen werden nur
 * die verknüpften Tickets und Features des Stands:
 *
 * - Ticketstatus: je Ticket und Statuswort ein Fakt, ein neuer Status ist ein neuer Fakt.
 * - Blocker: je verknüpftem Ticket und offener Abhängigkeit (`openBlockers`, dieselbe Regel wie
 *   Board und Autopilot) ein Fakt.
 * - Featureabschluss: ein Feature (verknüpft oder das eines verknüpften Tickets) ist abgeschlossen,
 *   wenn es nicht eingestellt ist, mindestens ein Ticket erledigt ist und keines mehr offen.
 *
 * Erledigt heißt wie bei den Abhängigkeiten: geschlossen im Hauptordner (`doneInMain` für Fassungen
 * aus einem Worktree). CI bleibt ohne Quelle.
 */
import { blockerLabel, isArchived, isDone, openBlockers } from '../workflow/board'
import type { Feature, Ticket, WorkflowSnapshot } from '../workflow/model'
import { factKey } from './events'
import type { WorkContextLink } from './links'
import type { FactDraft } from './native-facts'

type Board = Pick<WorkflowSnapshot, 'features' | 'tickets' | 'doneInMain'>

const trimmed = (ref: string) => ref.replace(/\/+$/, '')

function doneIn(board: Board) {
  const doneInMain = board.doneInMain ?? []
  return (ticket: Ticket): boolean =>
    ticket.worktree === undefined ? isDone(ticket) : doneInMain.includes(ticket.path)
}

const label = (ticket: Ticket) => `${ticket.feature} #${ticket.number} ${ticket.title}`.trim()

/** Abgeschlossen: nicht eingestellt, etwas erledigt und nichts mehr offen (`wontfix` und Archiv zählen nicht). */
function featureDone(feature: Feature, tickets: readonly Ticket[], done: (ticket: Ticket) => boolean): boolean {
  if (feature.sunset) return false
  const own = tickets.filter((ticket) => ticket.feature === feature.id)
  const open = own.filter((ticket) => !done(ticket) && !isArchived(ticket) && ticket.status !== 'wontfix')
  return open.length === 0 && own.some(done)
}

/** Die Fakten zu den Verknüpfungen eines Stands; Schlüssel je Stand, damit jeder einmal wirkt. */
export function boardFacts(
  contextId: string,
  links: readonly Pick<WorkContextLink, 'kind' | 'ref'>[],
  board: Board,
  at: number
): FactDraft[] {
  const done = doneIn(board)
  const facts: FactDraft[] = []
  const features = new Set<string>()
  const base = { source: 'board' as const, at }
  for (const link of links) {
    const ref = trimmed(link.ref)
    if (link.kind === 'feature') features.add(ref)
    if (link.kind !== 'ticket') continue
    const ticket = board.tickets.find((item) => item.path === ref)
    if (!ticket) continue
    const home = board.features.find((feature) => feature.id === ticket.feature)
    if (home) features.add(trimmed(home.path))
    const status = ticket.status || 'unknown'
    facts.push({
      ...base,
      key: factKey(contextId, 'ticket', ticket.path, status),
      kind: 'ticket',
      ...(done(ticket) ? { outcome: 'completed' as const } : {}),
      subject: `${label(ticket)} · ${status}`
    })
    for (const blocker of openBlockers(ticket, board.tickets, board.doneInMain ?? []))
      facts.push({
        ...base,
        key: factKey(contextId, 'blocker', ticket.path, blocker.id),
        kind: 'blocker',
        subject: `${label(ticket)} ← ${blockerLabel(blocker)}${blocker.ticket ? ` ${blocker.ticket.title}` : ''}`
      })
  }
  for (const feature of board.features)
    if (features.has(trimmed(feature.path)) && featureDone(feature, board.tickets, done))
      facts.push({
        ...base,
        key: factKey(contextId, 'feature-done', feature.path),
        kind: 'feature-done',
        outcome: 'completed',
        subject: feature.title || feature.id
      })
  return facts
}
