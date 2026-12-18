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
