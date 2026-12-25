/**
 * Die Freigabekriterien auf der Seite eines Releases als Zeilen mit Wort, und die Tickets, die „Kriterium hinzufügen …“
 * und „Meldung zuordnen …“ finden (releases/10 und 12), ohne Vue. Den Stand sagt `shared/releases/criteria.ts`.
 */
import { criterionStands, metCount, type CriterionStand } from '../../../shared/releases/criteria'
import type { ReleaseCriterion } from '../../../shared/releases/model'
import { isScopeEntry } from '../../../shared/releases/read'
import { ticketEntry } from '../../../shared/releases/scope'
import type { Ticket } from '../../../shared/workflow/model'
import { m } from '../composables/use-i18n'
import { ticketReference, ticketWord, type ReleaseSource, type TicketWord } from './releases-view'

interface CriterionRow {
  readonly title: string
  /** „alpha #04“; ohne Ticket nichts. */
  readonly reference?: string
  readonly state: TicketWord
  /** Das Ticket gibt es nicht. */
  readonly missing: boolean
  /** Von Hand abgehakt oder nicht; mit Ticket `undefined`. */
  readonly done?: boolean
}

export interface CriteriaView {
  readonly rows: readonly CriterionRow[]
  readonly met: number
  /** So viele sind nicht erfüllt, auch die mit laufendem oder ohne auffindbares Ticket. */
  readonly open: number
}

function wordOf(stand: CriterionStand, source: ReleaseSource): TicketWord {
  const { criteria, notFound } = m().workflow.releases
  if (stand.state === 'ticket') return ticketWord(stand.ticket, source)
  if (stand.state === 'met') return { word: criteria.met, icon: 'check' }
  return { word: stand.state === 'open' ? criteria.open : notFound }
}

/** „alpha #04“ aus `<bereich>/NN`, auch wenn es das Ticket nicht gibt. */
export function referenceOf(id: string, source: ReleaseSource): string {
  const at = id.lastIndexOf('/')
  return ticketReference({ feature: id.slice(0, at), number: id.slice(at + 1) }, source)
}

/** Die Zeilen in der Reihenfolge der Liste, mit der Summe. */
export function criteriaView(criteria: readonly ReleaseCriterion[], source: ReleaseSource): CriteriaView {
  const stands = criterionStands(criteria, source.tickets)
  const met = metCount(stands)
  const rows = criteria.flatMap((one, at): CriterionRow[] => {
    const stand = stands[at]
    if (!stand) return []
    const row = { title: one.title, state: wordOf(stand, source), missing: stand.state === 'missing' }
    return ['done' in one ? { ...row, done: one.done } : { ...row, reference: referenceOf(one.ticket, source) }]
  })
  return { rows, met, open: criteria.length - met }
}

/** Ein Ticket zur Wahl; `id` ist `<bereich>/NN`. */
interface TicketChoice {
  readonly id: string
  readonly reference: string
  readonly title: string
  readonly state: TicketWord
}

const choiceOf = (ticket: Ticket, source: ReleaseSource): TicketChoice => ({
  id: ticketEntry(ticket).id,
  reference: ticketReference(ticket, source),
  title: ticket.title,
  state: ticketWord(ticket, source)
})

/** Die ersten `limit` Tickets, deren Kennung oder Titel jedes Wort der Suche enthält; auch erledigte, ohne `except`. */
export function ticketChoices(
  query: string,
  source: ReleaseSource,
  limit: number,
  except: readonly string[] = []
): TicketChoice[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const fits = (ticket: Ticket): boolean => {
    const text = `${ticketReference(ticket, source)} ${ticket.title}`.toLowerCase()
    const entry = ticketEntry(ticket)
    return isScopeEntry(entry) && !except.includes(entry.id) && words.every((word) => text.includes(word))
  }
  return source.tickets
    .filter(fits)
    .slice(0, limit)
    .map((ticket) => choiceOf(ticket, source))
}

/** Das gewählte Ticket im Feld: „alpha #04 Titel“, ohne Titel, wenn es das Ticket nicht gibt; `''` ohne Wahl. */
export function chosenLabel(id: string | undefined, source: ReleaseSource): string {
  if (id === undefined) return ''
  const ticket = source.tickets.find((one) => ticketEntry(one).id === id)
  return ticket ? `${ticketReference(ticket, source)} ${ticket.title}` : referenceOf(id, source)
}
