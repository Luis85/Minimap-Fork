/**
 * Welche Tickets in einem Commit stecken, gelesen aus Git statt aus den Laufdateien: Ein Paket, dessen Merge dort noch niemand
 * eingetragen hat, steckte sonst unbemerkt im Schnitt, samt seinen offenen Befunden.
 */
import { repositoryAt } from '../leitstand/git.ts'
import { isDocumentTicket, isProven, nameOf } from '../leitstand/zaehlen.ts'
import { readTicket, splitBlockerId, ticketLocation } from '../../src/shared/workflow/markdown.ts'
import type { Ticket } from '../../src/shared/workflow/model.ts'
import { grouped } from '../leitstand/vereinen.ts'
import type { Git } from './git.ts'
import { areasIn, idsIn, packagesIn, sameId, wholeWordsIn } from './kennungen-im-text.ts'
import { ANY_AREA, looselyNamed, type Named, namedTickets } from './tickets-im-betreff.ts'

/**
 * `gebaut`: ein Commit bringt es, oder seine Stufe sagt es. `unklar`: Etwas mit seiner Nummer steckt darin, aber mehrere Tickets
 * kommen dafür infrage. `genannt`: Ein Commit nennt es nur nebenbei, ohne Bereich oder ändert nur Text. `kein Ticket`: Der Name ist keines.
 */
export type Trace = 'gebaut' | 'unklar' | 'genannt' | 'nicht zu finden' | 'kein Ticket'

/** Was die Commits eines Schnitts über seine Pakete sagen. */
export interface Evidence {
  /** Sagt zu dem Namen eines Tickets, ob und wie es in den Schnitt kam. */
  traceOf: (name: string) => Trace
  /** Ob ein Commit diesen Befund nennt. */
  namesFinding: (id: string) => boolean
  /**
   * Ob ein Betreff einen Branch nennt, der wie das Paket heißt; mit `anyWord` genügt der Name als ganzes Wort. Der Bereich eines
   * Tickets, das es gibt, zählt nicht.
   */
  namesPackage: (id: string, anyWord: boolean) => boolean
  /** Ob ein Betreff ein Ticket nennt, das es gibt, aus einem Bereich, der wie das Paket heißt. */
  namesArea: (id: string) => boolean
  /** Ein Commit, der einen Pull Request bringt und im Betreff kein Ticket nennt, das es gibt. */
  nameless: () => string | undefined
}

interface Change {
  hash: string
  subject: string
  body: string
  /** Er ändert nur Markdown. */
  isText: boolean
}
interface Mention extends Named {
  isText: boolean
}

/** Trennen Commits und die Teile eines Commits; in Betreff, Text und Dateinamen kommen sie nicht vor. */
const [COMMIT, PART] = ['\u0001', '\u0002']

/** Git setzt Namen mit besonderen Zeichen in Anführungszeichen. */
const isMarkdown = (file: string): boolean => /\.md"?$/iu.test(file)
/** Tickets, Pläne und Berichte: Wer nur sie ändert, trägt etwas nach und bringt nichts. */
const isUpkeep = (file: string): boolean => isMarkdown(file) && /^"?\.scratch\//u.test(file)

/**
 * Die Commits seit `base`, ohne die, die nur Markdown unter `.scratch/` ändern. Alle Commits, nicht nur Merges: Ein Ticket kommt auch
 * ohne eigenen Merge an.
 */
function changesSince(git: Git, base: string, commit: string): { changes: Change[]; upkeep: Change[] } {
  const log = git.text(
    'log',
    '--no-show-signature',
    '--diff-merges=first-parent',
    '--no-renames',
    '--name-only',
    '--format=%x01%H%x02%s%x02%b%x02',
    `${base}..${commit}`,
    '--'
  )
  const all = log
    .split(COMMIT)
    .slice(1)
    .map((block) => {
      const [hash = '', subject = '', body = '', files = ''] = block.split(PART)
      const changed = files.split('\n').filter(Boolean)
      const only = (which: (file: string) => boolean): boolean => changed.length > 0 && changed.every(which)
      return { hash, subject, body, isText: only(isMarkdown), isUpkeep: only(isUpkeep) }
    })
  return { changes: all.filter((one) => !one.isUpkeep), upkeep: all.filter((one) => one.isUpkeep) }
}

const mentionsIn = (changes: readonly Change[], isArea: (area: string) => boolean): Mention[] =>
  changes.flatMap(({ subject, body, isText }) =>
    [...namedTickets(subject, body), ...looselyNamed(subject, body, isArea)].map((one) => ({ ...one, isText }))
  )

/** So kommt ein Pull Request an: als Merge oder zusammengefasst in einem Commit, `Bon drucken (#12)`. */
const PULL_REQUEST = /^Merge pull request #\d+ |\(#\d+\)$/u

interface TicketFile {
  /** Der Dateiname ohne Endung, `05-bon`. */
  title: string
  ticket: Ticket | undefined
}

/** Ein geschlossenes Ticket heißt auf dem Board `resolved`; diese Worte schreibt man leicht von Hand und meint dasselbe. */
const CLOSED: ReadonlySet<string> = new Set(['done', 'closed', 'verify', 'build'])
const isBuilt = ({ ticket }: TicketFile): boolean =>
  !!ticket && (isProven(ticket) || CLOSED.has(ticket.stage) || CLOSED.has(ticket.status))

/** Was die Stufen sagen: gelesen aus der gemeinten Datei; steht nicht fest, welche es ist, zählen alle mit der Nummer. */
function byStage(files: readonly TicketFile[], title: string | undefined): Trace {
  const own = files.filter((one) => one.title === title)
  const meant = own.length ? own : files
  if (!meant.some(isBuilt)) return 'nicht zu finden'
  return meant.every(isBuilt) && (own.length || !title) ? 'gebaut' : 'unklar'
}

/** Trägt nur ein Ticket die Nummer, genügt sie: Branches heißen oft anders als die Datei (`kasse-05-befunde`). */
const meansOnly = (title: string | undefined, only: string): Trace => (!title || title === only ? 'gebaut' : 'unklar')

/** Tragen mehrere Tickets die Nummer, schließt ein Name nur dann das andere aus, wenn es beide gibt. */
function meansOneOf(named: string | undefined, title: string | undefined, titles: readonly string[]): Trace {
  const areKnown = [named, title].every((one) => one !== undefined && titles.includes(one))
  return areKnown ? 'nicht zu finden' : 'unklar'
}

/** Ob ein Commit, der das Ticket mit `named` nennt, `title` meint, wenn im Stand die Dateien `titles` seine Nummer tragen. */
function meansSame(named: string | undefined, title: string | undefined, titles: readonly string[]): Trace {
  if (title && named === title) return 'gebaut'
  const [first, ...others] = titles
  if (first === undefined) return named && title ? 'unklar' : 'gebaut'
  return others.length ? meansOneOf(named, title, titles) : meansOnly(title, first)
}

/** Die Tickets im Stand, gesucht ohne Groß- und Kleinschreibung: Im Betreff steht auch einmal `Kasse/05`. */
function boardAt(root: string, commit: string) {
  const repository = repositoryAt(root)
  const areas = grouped(repository.files(commit, '.scratch'), (path) => ticketLocation(path)?.feature.toLowerCase())
  const placesOf = (id: string) => {
    const { feature = '', number } = splitBlockerId(id)
    return (areas.get(feature) ?? []).flatMap((path) => {
      const at = ticketLocation(path)
      return at?.number === number ? [{ path, file: at.file }] : []
    })
  }
  return {
    hasArea: (area: string): boolean => areas.has(area),
    hasTicket: (id: string): boolean => placesOf(id).length > 0,
    filesOf: (id: string): TicketFile[] =>
      placesOf(id).map(({ path, file }) => ({
        title: file.replace(/\.md$/iu, '').toLowerCase(),
        ticket: readTicket(path as Ticket['path'], repository.read(commit, path) ?? '', '')
      }))
  }
}
type Board = ReturnType<typeof boardAt>

const lowered = (one: Mention): Mention => ({
  ...one,
  id: one.id.toLowerCase(),
  ...(one.title && { title: one.title.toLowerCase() })
})

/**
 * Ob ein Commit die Nummer nennt, ohne dass der Bereich feststeht: `12 gemergt`, oder `befunde-kasse-05` für `kasse/05`, solange es
 * keinen Bereich `befunde-kasse` gibt.
 */
function isBeside(one: Mention, id: string, board: Board): boolean {
  const { feature = '', number } = splitBlockerId(one.id)
  if (feature === ANY_AREA) return id.endsWith(`/${number}`)
  return one.isBranch && one.id.endsWith(`-${id}`) && !board.hasArea(feature)
}

function traceOf(text: string, mentions: readonly Mention[], upkeep: readonly Mention[], board: Board): Trace {
  const name = nameOf(text.toLowerCase())
  if (!name) return 'kein Ticket'
  const { id } = name
  const title = name.file?.replace(/\.md$/u, '')
  const files = board.filesOf(id)
  const titles = files.map((one) => one.title)
  const meant = files.filter((one) => !title || one.title === title)
  // Ein Commit, der nur Text ändert, baut nur, was Text bringen soll; sonst nennt er das Ticket höchstens.
  const isDocument = meant.some(({ ticket }) => ticket && isDocumentTicket(ticket))
  const traces = [...mentions, ...(isDocument ? upkeep : [])].flatMap((one): Trace[] => {
    if (one.id !== id) return isBeside(one, id, board) ? ['genannt'] : []
    const same = meansSame(one.title, title, titles)
    const counts = one.brings && (isDocument || !one.isText)
    return [counts || same === 'nicht zu finden' ? same : 'genannt']
  })
  const found = new Set([byStage(files, title), ...traces])
  return (['gebaut', 'unklar', 'genannt'] as const).find((one) => found.has(one)) ?? 'nicht zu finden'
}

/** Die Tickets, die es gibt: im Stand und in den Paketen der Laufdateien. */
function ticketsOf(board: Board, planned: readonly string[]) {
  const ids = new Set(planned.flatMap((one) => nameOf(one.toLowerCase())?.id ?? []))
  const areas = new Set([...ids].map((id) => splitBlockerId(id).feature ?? ''))
  return {
    isArea: (area: string): boolean => board.hasArea(area) || areas.has(area),
    /** Ob genau dieses Ticket im Stand oder in den Laufdateien steht; nur dann ist der Name davor sein Bereich und kein Paket. */
    isTicket(name: string): boolean {
      const { id } = nameOf(name) ?? {}
      return id !== undefined && (ids.has(id) || board.hasTicket(id))
    },
    /** Kennt der Stand den Bereich nicht, genügt er in den Laufdateien. */
    has(id: string): boolean {
      const area = splitBlockerId(id).feature ?? ''
      if (ids.has(id)) return true
      return board.hasArea(area) ? board.hasTicket(id) : areas.has(area)
    }
  }
}

/** `Umstieg auf node/24` und `bon-2` nennen kein Ticket, und eines im Text darunter sagt nicht, was der Commit bringt. */
const namesTicket = ({ subject }: Change, tickets: ReturnType<typeof ticketsOf>): boolean =>
  namedTickets(subject).some(({ id }) => tickets.has(id.toLowerCase()))

/**
 * Liest die Commits von `base` bis `commit` einmal und beantwortet daraus jede Frage zu einem Paket. `planned` sind die Tickets aller
 * Pakete.
 */
export function evidenceIn(
  root: string,
  git: Git,
  { base, commit, planned }: { base: string; commit: string; planned: readonly string[] }
): Evidence {
  const { changes, upkeep } = changesSince(git, base, commit)
  const board = boardAt(root, commit)
  const tickets = ticketsOf(board, planned)
  const [mentions, written] = [changes, upkeep].map((all) => mentionsIn(all, tickets.isArea).map(lowered))
  const inSubjects = (read: (text: string) => string[]) => new Set(changes.flatMap(({ subject }) => read(subject)))
  const [findings, packages, words, areas] = [
    inSubjects(idsIn),
    inSubjects((text) => packagesIn(text, tickets.isTicket)),
    inSubjects((text) => wholeWordsIn(text, tickets.isTicket)),
    inSubjects((text) => areasIn(text, tickets.isTicket))
  ]
  const inBodies = new Set(changes.flatMap(({ body }) => idsIn(body)))
  return {
    traceOf: (name) => traceOf(name, mentions ?? [], written ?? [], board),
    namesFinding: (id) => findings.has(sameId(id)) || inBodies.has(sameId(id)),
    namesPackage: (id, anyWord) => (anyWord ? words : packages).has(sameId(id)),
    namesArea: (id) => areas.has(sameId(id)),
    nameless: () => changes.find((one) => PULL_REQUEST.test(one.subject) && !namesTicket(one, tickets))?.hash
  }
}
