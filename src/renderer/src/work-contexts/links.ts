/** Entscheidungen der Verknüpfungen eines Arbeitsstands (M15, Ticket 57). */
import type { LinkView } from '../../../shared/work-contexts/links'

/** Übernehmen: eine geänderte Datei oder eine aktuelle aus einer anderen Arbeitskopie. */
export function adoptable(link: LinkView): boolean {
  return link.status === 'changed' || (!link.here && link.status === 'current')
}

/** Ein Zustand, der nach dem Nutzer verlangt, steht hervorgehoben. */
export function emphasized(link: LinkView): boolean {
  return link.status === 'changed' || link.status === 'missing'
}

/** Was eine Verknüpfung zeigt: Nummer und Titel des Tickets, Titel des Features, sonst ihr Verweis. */
export function linkLabel(
  link: Pick<LinkView, 'kind' | 'ref'>,
  board: {
    tickets: readonly { path: string; number: string | number; title: string }[]
    features: readonly { path: string; title: string }[]
  }
): string {
  if (link.kind === 'ticket') {
    const ticket = board.tickets.find((item) => item.path === link.ref)
    if (ticket) return `${ticket.number} · ${ticket.title}`
  }
  if (link.kind === 'feature') return board.features.find((item) => item.path === link.ref)?.title ?? link.ref
  return link.ref
}
