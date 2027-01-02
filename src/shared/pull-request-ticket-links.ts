/**
 * Tickets mit Pull Requests verknüpfen (remote-control/530): Auftrag und Ergebnis, für Agenten, CLI, Fenster und Handy
 * gleich. Ein Auftrag nennt mehrere Pull Requests; das Ergebnis hat je Pull Request einen Eintrag mit Erfolg oder Grund.
 */
import * as v from 'valibot'
import type { Refused } from './file-problem'

/** So viele Pull Requests und so viele Tickets nimmt ein Aufruf; darüber lehnt Minimap ihn ab, statt zu kürzen. */
export const MAX_LINK_PULLS = 50
export const MAX_LINK_TICKETS = 500

const text = v.pipe(v.string(), v.trim(), v.nonEmpty(), v.maxLength(1024))
const refs = v.optional(v.array(text), [])
/** `pull`: Kennung der Akte oder Nummer wie `#428`; Tickets als Pfad oder `bereich/nummer`. */
const ticketLinkOrder = v.strictObject({ pull: text, link: refs, unlink: refs })
export type TicketLinkOrder = v.InferOutput<typeof ticketLinkOrder>

export const ticketLinkOrders = v.pipe(
  v.array(ticketLinkOrder),
  v.minLength(1),
  v.maxLength(MAX_LINK_PULLS),
  v.check((orders) => orders.every(({ link, unlink }) => link.length + unlink.length > 0)),
  v.check(
    (orders) => orders.reduce((all, { link, unlink }) => all + link.length + unlink.length, 0) <= MAX_LINK_TICKETS
  )
)

/** `ambiguous`: Die Nummer gibt es mehrfach, `paths` nennt sie. `both`: verknüpfen und lösen zugleich. */
const problem = v.strictObject({
  ticket: v.string(),
  problem: v.picklist(['unknown', 'ambiguous', 'both']),
  paths: v.exactOptional(v.array(v.string()))
})
export type TicketLinkProblem = v.InferOutput<typeof problem>

/**
 * Warum an einem Pull Request nichts geändert ist. `tickets`: `problems` nennt die Tickets. `no-record`: Er steht nur bei
 * der Plattform. `stale`, `busy`: Jemand anderes schreibt gerade.
 */
const ticketLinkReasons = [
  ...(['missing', 'tickets', 'no-record', 'closed'] as const),
  ...(['damaged', 'copies', 'stale', 'busy', 'unavailable'] as const)
] as const

const linkedTickets = v.strictObject({
  pull: v.string(),
  id: v.string(),
  changed: v.boolean(),
  tickets: v.array(
    v.strictObject({ ticket: v.string(), path: v.string(), outcome: v.picklist(['linked', 'unlinked', 'unchanged']) })
  ),
  /** So viele Tickets sind danach verknüpft. */
  total: v.number()
})

export const ticketLinkResult = v.union([
  linkedTickets,
  v.strictObject({
    pull: v.string(),
    id: v.exactOptional(v.string()),
    reason: v.picklist(ticketLinkReasons),
    problems: v.exactOptional(v.array(problem))
  })
])
interface TicketsRefused extends Refused<(typeof ticketLinkReasons)[number]> {
  pull: string
  id?: string
  problems?: TicketLinkProblem[]
}
export type TicketLinkResult = v.InferOutput<typeof linkedTickets> | TicketsRefused
