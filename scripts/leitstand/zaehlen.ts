/**
 * Rechnet die Zahlen der Meilensteine aus den Tickets: Auf dem Stand-Branch heißt die Stufe `build` gebaut und `verify`
 * belegt, ein geschlossenes Ticket im Haupt-Branch ist übertragen. Dazu gilt als gebaut, was die Fachbereiche in ihren
 * Paketen als gemergt melden. Ein Meilenstein ohne Tickets behält seine Zahlen.
 */
import { splitBlockerId, readTicket, ticketLocation } from '../../src/shared/workflow/markdown.ts'
import type { Ticket } from '../../src/shared/workflow/model.ts'
import type { Repository } from './git.ts'
import type { Department, Pack, Run, Strand } from './schema.ts'

const FOLDER = '.scratch'

/** `bereich/7` und `bereich/07` sind dasselbe Ticket; ohne Bereich ist es keines. */
export function ticketId(text: string): string | undefined {
  const { feature, number } = splitBlockerId(text.trim())
  return feature && /^\d+$/.test(number) && /^[\w.-]+$/.test(feature)
    ? `${feature}/${number.padStart(2, '0')}`
    : undefined
}

type Step = 'open' | 'built' | 'proven'
const STEPS: Record<string, Step> = { build: 'built', verify: 'proven', closed: 'proven' }
const isClosed = (ticket: Ticket | undefined): boolean => ticket?.stage === 'closed' || ticket?.status === 'resolved'

/** Liest Tickets eines Branches; die Dateiliste je Bereich nur einmal. */
function ticketsOn(repository: Repository, ref: string): (id: string) => Ticket | undefined {
  const areas = new Map<string, Map<string, string>>()
  const filesOf = (area: string): Map<string, string> => {
    const known = areas.get(area)
    if (known) return known
    const files = repository.files(ref, `${FOLDER}/${area}/issues`)
    const byNumber = new Map(files.map((file) => [ticketLocation(file)?.number ?? '', file]))
    areas.set(area, byNumber)
    return byNumber
  }
  return (id) => {
    const { feature = '', number } = splitBlockerId(id)
    const file = filesOf(feature).get(number)
    const text = file && repository.read(ref, file)
    return file && text ? readTicket(file as Ticket['path'], text, '') : undefined
  }
}

/** Die Tickets, die ein Paket als gemergt meldet: einzeln mit ihren Merges, oder alle, sobald das Paket seinen Commit hat. */
function mergedTickets(packages: readonly Pack[]): Set<string> {
  const ids = packages.flatMap(({ commit, tickets }) =>
    (tickets ?? []).flatMap((ticket) => {
      const { id, merges } = typeof ticket === 'string' ? { id: ticket, merges: [] } : ticket
      return commit || merges.length ? [ticketId(id)] : []
    })
  )
  return new Set(ids.filter((id) => id !== undefined))
}

interface Counted {
  strand: number
  milestone: number
  title: string
  counts: { total: number; built: number; proven: number; delivered: number }
  /** Tickets, die es auf dem Stand-Branch nicht gibt; sie zählen als offen. */
  unknown: string[]
}

export function countTickets(run: Run, departments: readonly Department[], repository: Repository): Counted[] {
  const packages = departments.flatMap((one) => (one.problem === undefined ? one.packages : []))
  const merged = mergedTickets([...run.packages, ...packages])
  const onStand = ticketsOn(repository, run.stand ?? '')
  const onMain = ticketsOn(repository, run.main ?? '')
  const countOne = (one: Strand['milestones'][number]) => {
    const ids = [...new Set((one.tickets ?? []).map((ticket) => ticketId(ticket) ?? ticket))]
    const read = ids.map((id) => {
      const ticket = onStand(id)
      const delivered = isClosed(onMain(id))
      const step = isClosed(ticket) || delivered ? 'proven' : (STEPS[ticket?.stage ?? ''] ?? 'open')
      return { id, known: !!ticket, delivered, proven: step === 'proven', built: step !== 'open' || merged.has(id) }
    })
    const how = (key: 'built' | 'proven' | 'delivered'): number => read.filter((ticket) => ticket[key]).length
    return {
      counts: { total: ids.length, built: how('built'), proven: how('proven'), delivered: how('delivered') },
      unknown: read.filter(({ known }) => !known).map(({ id }) => id)
    }
  }
  return run.strands.flatMap(({ milestones }, strand) =>
    milestones.flatMap((one, milestone) =>
      one.tickets?.length ? [{ strand, milestone, title: one.title, ...countOne(one) }] : []
    )
  )
}
