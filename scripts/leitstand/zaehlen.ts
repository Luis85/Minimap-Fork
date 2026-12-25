/**
 * Rechnet die Zahlen der Stränge und Meilensteine aus ihren Tickets, wie sie auf dem Stand-Branch stehen. Gebaut heißt: Die
 * Stufe ist `build`, ein Paket nennt den Merge, oder ein Merge auf dem Stand-Branch beginnt mit dem Ticket. Belegt heißt
 * `verify` oder geschlossen, übertragen heißt im Haupt-Branch geschlossen. Was kein Ticket nennt, behält seine Zahlen;
 * was sich nicht belegen lässt, fehlt.
 */
import { isDone, openBlockers } from '../../src/shared/workflow/board.ts'
import {
  featureInfo,
  legacyField,
  readTicket,
  splitBlockerId,
  ticketLocation
} from '../../src/shared/workflow/markdown.ts'
import type { Ticket } from '../../src/shared/workflow/model.ts'
import type { Repository } from './git.ts'
import type { Department, Pack, Run, Strand } from './schema.ts'

const FOLDER = '.scratch'

interface Name {
  id: string
  /** Der Dateiname, wenn die Laufdatei ihn nennt; nötig, wo zwei Tickets eines Bereichs dieselbe Nummer tragen. */
  file?: string
}

/** `bereich/7` und `bereich/07` sind dasselbe Ticket, `bereich/07-titel` nennt dazu die Datei; ohne Bereich ist es keines. */
function nameOf(text: string): Name | undefined {
  const { feature, number: rest } = splitBlockerId(text.trim().replace(/\.md$/, ''))
  const number = /^(\d+)(?:-.+)?$/.exec(rest)?.[1]
  if (!feature || !number || !/^[\w.-]+$/.test(feature)) return undefined
  const id = `${feature}/${number.padStart(2, '0')}`
  return rest === number ? { id } : { id, file: `${rest}.md` }
}
export const ticketId = (text: string): string | undefined => nameOf(text)?.id
const idOf = ({ feature, number }: Pick<Ticket, 'feature' | 'number'>): string => `${feature}/${number}`

const BRANCH = /^Merge (?:remote-tracking )?branch '([^']+)'|^Merge pull request #\d+ from (\S+)/
/** Das Ticket, mit dem der Betreff eines Merges beginnt oder das der gemergte Branch im Namen trägt (`pr-12/kasse-04`). */
export function mergedTicket(subject: string): string | undefined {
  const branch = BRANCH.exec(subject)
  const name = branch ? (branch[1] ?? branch[2] ?? '') : (/^[\w./-]+/.exec(subject)?.[0] ?? '')
  const parts = /(?:^|\/)([\w.-]+)[/-](\d+)$/.exec(name)
  return parts ? ticketId(`${parts[1]}/${parts[2]}`) : undefined
}

const PULL_REQUEST = /^Merge pull request #(\d+) |\(#(\d+)\)$/
const pullRequestsIn = (subjects: readonly string[]): Set<string> =>
  new Set(
    subjects.flatMap((subject) => {
      const found = PULL_REQUEST.exec(subject)
      return found ? [found[1] ?? found[2] ?? ''] : []
    })
  )

/** Ein Branch, wie `zaehlen` ihn liest; jede Datei und jede Liste höchstens einmal. */
interface Branch {
  /** `undefined` auch dann, wenn mehrere Dateien infrage kommen. */
  ticket(id: string): Ticket | undefined
  files(id: string): string[]
  /** Der Titel des Bereichs aus seiner `spec.md`, sonst aus dem Namen des Ordners. */
  areaTitle(area: string): string
  isMerged(id: string): boolean
  hasPullRequest(number: string): boolean
}

function once<T>(read: (key: string) => T): (key: string) => T {
  const known = new Map<string, T>()
  return (key) => {
    if (!known.has(key)) known.set(key, read(key))
    return known.get(key) as T
  }
}

/** `named`: die Dateinamen aus der Laufdatei je Ticket. */
function branchOf(repository: Repository, ref: string, main: string, named: ReadonlyMap<string, string>): Branch {
  const listed = once((area) => repository.files(ref, `${FOLDER}/${area}/issues`))
  const filesOf = (id: string): string[] => {
    const { feature = '', number } = splitBlockerId(id)
    const file = named.get(id)
    return listed(feature).filter((path) => {
      const at = ticketLocation(path)
      return at?.number === number && (!file || at.file === file)
    })
  }
  const merged = once(() => new Set(repository.merges(ref).map(mergedTicket)))
  const arrived = once(() => pullRequestsIn(repository.arrived(ref, main)))
  return {
    ticket: once((id) => {
      const [file, ...others] = filesOf(id)
      const text = file && !others.length && repository.read(ref, file)
      return file && text ? readTicket(file as Ticket['path'], text, '') : undefined
    }),
    files: filesOf,
    areaTitle: once((area) => featureInfo(area, repository.read(ref, `${FOLDER}/${area}/spec.md`)).title),
    isMerged: (id) => merged('').has(id),
    hasPullRequest: (number) => arrived('').has(number)
  }
}

/** Die Tickets, die ein Paket als gemergt meldet: einzeln mit ihren Merges, oder alle, sobald das Paket seinen Commit hat. */
function reportedTickets(packages: readonly Pack[]): Set<string> {
  const ids = packages.flatMap(({ commit, tickets }) =>
    (tickets ?? []).flatMap((ticket) => {
      const { id, merges } = typeof ticket === 'string' ? { id: ticket, merges: [] } : ticket
      return commit || merges.length ? [ticketId(id)] : []
    })
  )
  return new Set(ids.filter((id) => id !== undefined))
}

const IN_REVIEW: ReadonlySet<string> = new Set(['verify', 'closed'])
const isProven = (ticket: Ticket | undefined): boolean => !!ticket && (isDone(ticket) || IN_REVIEW.has(ticket.stage))

/** Ein Ticket des Vorhabens mit dem, was der Stand-Branch darüber belegt. */
interface Fact {
  id: string
  branch: Branch
  ticket: Ticket | undefined
  built: boolean
  proven: boolean
  delivered: boolean
}

interface Counts {
  total: number
  built: number
  proven: number
  delivered: number
}

const countsOf = (facts: readonly Fact[]): Counts => {
  const how = (key: 'built' | 'proven' | 'delivered'): number => facts.filter((fact) => fact[key]).length
  return { total: facts.length, built: how('built'), proven: how('proven'), delivered: how('delivered') }
}

/** Was ein Ticket noch aufhält. Im selben Stand genügt ein gebauter Blocker, von außen zählt er ab der Prüfspalte. */
function holders(ticket: Ticket, branch: Branch, built: ReadonlySet<string>): string[] {
  const known = ticket.blockedBy.flatMap((id) => {
    const { feature = ticket.feature, number } = splitBlockerId(id)
    return branch.ticket(`${feature}/${number}`) ?? []
  })
  return openBlockers(ticket, known, [])
    .filter((blocker) => !isProven(blocker.ticket) && !built.has(idOf(blocker)))
    .map(idOf)
}

/** `**Wartet auf:**` nennt Pull Requests; erfüllt ist die Zeile, sobald der Stand-Branch jeden davon enthält. */
function waitsOutside({ markdown }: Ticket, branch: Branch): boolean {
  const line = legacyField(markdown, 'Wartet auf')
  if (!line) return false
  const numbers = [...line.matchAll(/#(\d+)/g)].map(([, number]) => number ?? '')
  return !numbers.length || !numbers.every(branch.hasPullRequest)
}

const FOR_USER: ReadonlySet<string> = new Set(['ready-for-human', 'needs-info'])

/** Tickets außerhalb des Strangs, die nur der Nutzer lösen kann und an denen offene Tickets des Strangs hängen. */
function yoursOf(facts: readonly Fact[], builtOn: (branch: Branch) => ReadonlySet<string>): string[] {
  const inside = new Set(facts.map(({ id }) => id))
  const seen = new Set<string>()
  const yours = new Set<string>()
  const queue = facts.filter(({ built }) => !built).map(({ id, branch }) => ({ id, branch }))
  for (const { id, branch } of queue) {
    const ticket = branch.ticket(id)
    if (!ticket || seen.has(id)) continue
    seen.add(id)
    if (!inside.has(id) && FOR_USER.has(ticket.status)) yours.add(id)
    queue.push(...holders(ticket, branch, builtOn(branch)).map((next) => ({ id: next, branch })))
  }
  return [...yours].toSorted()
}

function areasOf(facts: readonly Fact[]) {
  const areaOf = ({ id }: Fact): string => splitBlockerId(id).feature ?? ''
  return [...new Set(facts.map(areaOf))]
    .map((id) => {
      const own = facts.filter((fact) => areaOf(fact) === id)
      const { total, built } = countsOf(own)
      return { id, title: own[0]?.branch.areaTitle(id) ?? id, total, built }
    })
    .toSorted((a, b) => b.total - a.total || a.title.localeCompare(b.title, 'de'))
}

/** Die Zahlen eines Strangs neben dem Balken, dazu die Tickets dahinter für den, der ihn führt. */
interface StrandMetrics {
  ready: string[]
  /** Baubar bis auf einen fremden Pull Request oder ein Wort des Nutzers. */
  held: string[]
  yours: string[]
  /** Fehlt, solange ein Ticket fehlt: Seine Kriterien kennt niemand. */
  criteria?: { done: number; total: number }
  /** Größter Bereich zuerst; leer, wenn es nur einen gibt. */
  areas: { id: string; title: string; total: number; built: number }[]
}

function metricsOf(facts: readonly Fact[]): StrandMetrics {
  const builtOn = (branch: Branch): Set<string> =>
    new Set(facts.filter((fact) => fact.built && fact.branch === branch).map(({ id }) => id))
  const free = facts.flatMap(({ id, ticket, branch, built }) =>
    ticket && !built && !holders(ticket, branch, builtOn(branch)).length ? [{ id, ticket, branch }] : []
  )
  const isReady = ({ ticket, branch }: (typeof free)[number]): boolean =>
    ticket.status === 'ready-for-agent' && !waitsOutside(ticket, branch)
  const criteria = facts.flatMap(({ ticket }) => ticket?.criteria ?? [])
  const areas = areasOf(facts)
  return {
    ready: free.filter(isReady).map(({ id }) => id),
    held: free.filter((one) => !isReady(one) && one.ticket.status !== 'claimed').map(({ id }) => id),
    yours: yoursOf(facts, builtOn),
    ...(facts.every(({ ticket }) => ticket) && {
      criteria: { done: criteria.filter(({ checked }) => checked).length, total: criteria.length }
    }),
    areas: areas.length > 1 ? areas : []
  }
}

/** Ein gezählter Teil. Tickets ohne eindeutige Datei auf dem Stand-Branch zählen mit, über sie ist aber nichts belegt. */
interface Counted {
  counts: Counts
  unknown: string[]
  /** Tickets, deren Nummer mehrfach vergeben ist, mit den Dateien. */
  ambiguous: string[]
}
export interface StrandCount {
  strand: number
  milestones: (Counted & { milestone: number })[]
  /** Nur, wenn der Strang seine Tickets selbst nennt. */
  own?: Counted & { outside: string[] }
  /** Nur, wenn für jeden Teil des Strangs die Tickets feststehen. */
  metrics?: StrandMetrics
}

type Milestone = Strand['milestones'][number]

/** Der Stand-Branch eines Meilensteins, sonst der seines Strangs, sonst der des Vorhabens. */
const standOf = (run: Run, strand: Strand, milestone?: Milestone): string =>
  milestone?.stand ?? strand.stand ?? run.stand ?? ''

/** Jeder Branch, aus dem `zaehlen` liest, mit dem Strang, dem er allein gehört. */
export function standsOf(run: Run): { stand: string; strand?: string }[] {
  const own = run.strands.flatMap((strand) =>
    [strand.stand, ...strand.milestones.map(({ stand }) => stand)].flatMap((stand) =>
      stand && stand !== run.stand ? [{ stand, strand: strand.title }] : []
    )
  )
  const first = own.filter(({ stand }, at) => own.findIndex((one) => one.stand === stand) === at)
  return [...(run.stand ? [{ stand: run.stand }] : []), ...first]
}

export function countStrands(run: Run, departments: readonly Department[], repository: Repository): StrandCount[] {
  const main = run.main ?? ''
  const packages = departments.flatMap((one) => (one.problem === undefined ? one.packages : []))
  const reported = reportedTickets([...run.packages, ...packages])
  const names = run.strands.flatMap(({ tickets, milestones }) =>
    [...(tickets ?? []), ...milestones.flatMap((one) => one.tickets ?? [])].map(nameOf)
  )
  const named = new Map(names.flatMap((name) => (name?.file ? [[name.id, name.file] as const] : [])))
  const branch = once((ref) => branchOf(repository, ref, main, named))
  const factsOf = (tickets: readonly string[], stand: string): Fact[] =>
    [...new Set(tickets.map((ticket) => ticketId(ticket) ?? ticket))].map((id) => {
      const on = branch(stand)
      const ticket = on.ticket(id)
      const inMain = branch(main).ticket(id)
      const delivered = !!inMain && (isDone(inMain) || inMain.stage === 'closed')
      const proven = isProven(ticket) || delivered
      const built = proven || ticket?.stage === 'build' || reported.has(id) || on.isMerged(id)
      return { id, branch: on, ticket, built, proven, delivered }
    })
  const counted = (facts: readonly Fact[]): Counted => {
    const unread = facts.filter(({ ticket }) => !ticket).map(({ id, branch: on }) => ({ id, files: on.files(id) }))
    return {
      counts: countsOf(facts),
      unknown: unread.filter(({ files }) => files.length < 2).map(({ id }) => id),
      ambiguous: unread
        .filter(({ files }) => files.length > 1)
        .map(({ id, files }) => `${id} (${files.map((file) => ticketLocation(file)?.file).join(', ')})`)
    }
  }
  return run.strands.flatMap((strand, at) => {
    const parts = strand.milestones.map((one) => factsOf(one.tickets ?? [], standOf(run, strand, one)))
    const inMilestones = parts.flat().filter(({ id }, place, all) => all.findIndex((one) => one.id === id) === place)
    const outside = factsOf(strand.tickets ?? [], standOf(run, strand)).filter(
      ({ id }) => !inMilestones.some((one) => one.id === id)
    )
    const all = [...inMilestones, ...outside]
    if (!all.length) return []
    const complete = !!strand.tickets?.length || parts.every((facts) => facts.length)
    return [
      {
        strand: at,
        milestones: parts.flatMap((facts, milestone) => (facts.length ? [{ milestone, ...counted(facts) }] : [])),
        ...(strand.tickets?.length && { own: { ...counted(all), outside: outside.map(({ id }) => id) } }),
        ...(complete && { metrics: metricsOf(all) })
      }
    ]
  })
}
