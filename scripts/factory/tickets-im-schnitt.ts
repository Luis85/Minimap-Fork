/**
 * Welche Tickets in einem Commit stecken, gelesen aus Git statt aus den Laufdateien: Ein Paket, dessen Merge dort noch niemand
 * eingetragen hat, steckte sonst unbemerkt im Schnitt, samt seinen offenen Befunden.
 */
import { repositoryAt } from '../leitstand/git.ts'
import { isDocumentTicket, isProven, nameOf } from '../leitstand/zaehlen.ts'
import { readTicket, splitBlockerId, ticketLocation } from '../../src/shared/workflow/markdown.ts'
import { type Ticket, triageStatuses } from '../../src/shared/workflow/model.ts'
import { grouped } from '../leitstand/vereinen.ts'
import { codeWithoutPackage, type FetchesOnly, fetchesOnlyIn, type Stray } from './code-ohne-paket.ts'
import type { Git } from './git.ts'
import { areasIn, idsIn, namesInside, packagesIn, sameId, wholeWordsIn } from './kennungen-im-text.ts'
import { ANY_AREA, type Brought, broughtIn, looselyNamed, type Named, namedTickets } from './tickets-im-betreff.ts'

/**
 * `gebaut`: ein Commit bringt es, oder seine Stufe sagt es. `unklar`: Etwas mit seiner Nummer steckt darin, aber mehrere Tickets
 * kommen dafür infrage. `genannt`: Ein Commit nennt es nur nebenbei oder ohne Bereich. `nur im Text`: Jeder, der es nennt, tut das
 * nebenbei und ändert nur Dokumente, wie ein Plan. `kein Ticket`: Der Name ist keines.
 */
export type Trace = 'gebaut' | 'unklar' | 'genannt' | 'nur im Text' | 'nicht zu finden' | 'kein Ticket'

/** Was die Commits eines Schnitts über seine Pakete sagen. */
export interface Evidence {
  /**
   * Sagt zu dem Namen eines Tickets, ob und wie es in den Schnitt kam, und durch welche Commits; ohne einen sagt es seine Stufe. `code`
   * sind jene davon, die mehr als Dokumente und Tests ändern.
   */
  traceOf: (name: string) => { trace: Trace; commits: string[]; code: string[] }
  /** Die Commits, die diesen Befund nennen; `code` sind jene davon, die mehr als Dokumente und Tests ändern. */
  findingIn: (id: string) => { commits: string[]; code: string[] }
  /**
   * Die Commits, deren Betreff einen Branch nennt, der wie das Paket heißt; mit `anyWord` genügt der Name als ganzes Wort oder in einem
   * längeren (`drucker-befunde`), der kein anderes Paket meint. Der Bereich eines Tickets, das es gibt, zählt nicht.
   */
  packageIn: (id: string, anyWord: boolean) => string[]
  /** Ob ein Betreff ein Ticket nennt, das es gibt, aus einem Bereich, der wie das Paket heißt. */
  namesArea: (id: string) => boolean
  /** Ein Commit, der einen Pull Request bringt und im Betreff kein Ticket nennt, das es gibt. */
  nameless: () => string | undefined
  /**
   * Dasselbe ohne die Commits, von denen jemand sagt, sie nennten das Paket nur. Bringt einer laut Betreff ein Ticket oder das Paket und
   * ändert mehr als Dokumente und Tests, zählt er trotzdem.
   */
  without: (commits: readonly string[]) => Evidence
  /**
   * Die Commits, die nach `commit` mit dem Paket zu tun haben, ohne Merges, die nur hereinholen, was in `commit` schon steckt: Ein
   * geprüfter Commit bleibt geprüft.
   */
  laterThan: (commit: string, pack: Sought) => Later
  /** Commits mit Code, die zu keinem Paket gehören; was in einem Stand aus `cuts` steckt, ist als ganzer Schnitt frei. */
  withoutPackage: () => Stray[]
}

/** Woran ein Commit zu erkennen ist, der ein Paket betrifft. */
interface Sought {
  id: string
  /** Die Namen seiner Tickets. */
  tickets: readonly string[]
  /** Die Kennungen seiner Befunde, auch der erledigten. */
  findings: readonly string[]
  /** Seine eingetragenen Commits, voll. */
  merges: readonly string[]
}

/** Spätere Commits zu einem Paket, je einmal. */
interface Later {
  /** Sie stehen als Merge am Paket. */
  entered: string[]
  /** Laut Betreff bringen sie das Paket oder eines seiner Tickets. */
  brought: string[]
  /** Sie nennen ein Ticket, einen Befund oder das Paket nur lose. */
  named: string[]
  /** Dasselbe, aber sie ändern nur Dokumente. */
  text: string[]
}

/** Was die Laufdateien über alle Pakete nennen. */
interface Known {
  /** Tickets, die in einem Paket stehen. */
  planned: readonly string[]
  /** Dasselbe und die Tickets, nach denen Pakete heißen. */
  tickets: readonly string[]
  /** Die eingetragenen Merges aller Pakete, voll. Ein Commit, den nur ein Urteil nennt, gehört damit noch keinem Paket. */
  merges: ReadonlySet<string>
  /** Commits, für die ein „frei“ über einen ganzen Schnitt gilt, voll. */
  cuts: readonly string[]
  /** Die Kennungen aller Pakete. */
  packages: readonly string[]
}

interface Change {
  hash: string
  subject: string
  body: string
  parents: string[]
  /** Er ändert nur Markdown. */
  isText: boolean
  /** Er ändert nur Dokumente. */
  isPlan: boolean
  /** Er ändert höchstens Dokumente und Tests. */
  isHarmless: boolean
}
interface Mention extends Named, Pick<Change, 'hash' | 'isText' | 'isPlan' | 'isHarmless'> {
  /** Laut Eintrag nennt er das Paket nur. */
  isNoted?: boolean
}

/** Trennen Commits und die Teile eines Commits; in Betreff, Text und Dateinamen kommen sie nicht vor. */
const [COMMIT, PART] = ['\u0001', '\u0002']

/** Git setzt Namen mit besonderen Zeichen in Anführungszeichen. */
const isMarkdown = (file: string): boolean => /\.md"?$/iu.test(file)
/**
 * Pläne und Dokumente: Markdown an der Wurzel, unter `docs/`, `.scratch/` und `.minimap/pull-requests/`. Anderes wird ausgeliefert, etwa
 * ein Skill, eine Vorlage oder ein Agent unter `.minimap/`: Wer es ändert, plant nicht nur.
 */
const isDocument = (file: string): boolean =>
  isMarkdown(file) && /^"?(?:(?:docs|\.scratch|\.minimap\/pull-requests)\/|[^/]+$)/u.test(file)
const isDocumentOrTest = (file: string): boolean => isDocument(file) || /^"?tests\//u.test(file)
/** Tickets, Pläne und Berichte: Wer nur sie ändert, trägt etwas nach und bringt nichts. */
const isUpkeep = (file: string): boolean => isMarkdown(file) && /^"?\.scratch\//u.test(file)

const linesOf = (text: string): string[] => text.split('\n').filter(Boolean)

/**
 * Je Merge die Dateien, in denen er von dem abweicht, was Git beim erneuten Mergen ergibt. Verwirft er den Code des Branches
 * (`-s ours`, `-X ours`), ist gegenüber seinem ersten Vorgänger nichts davon zu sehen. Statt eines Merges aus mehr als zwei Ständen
 * nennt Git eine Warnung; sie steht dann wie eine Datei da, die kein Dokument ist, und der Merge gilt nicht als harmlos.
 */
function deviationsIn(git: Git, range: string): Map<string, string[]> {
  const log = git.text(
    'log',
    '--no-show-signature',
    '--merges',
    '--diff-merges=remerge',
    '--no-renames',
    '--name-only',
    '--format=%x01%H%x02',
    range,
    '--'
  )
  return new Map(
    log
      .split(COMMIT)
      .slice(1)
      .map((block) => {
        const [hash = '', files = ''] = block.split(PART)
        return [hash, linesOf(files)]
      })
  )
}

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
    '--format=%x01%H%x02%s%x02%b%x02%P%x02',
    `${base}..${commit}`,
    '--'
  )
  const deviations = deviationsIn(git, `${base}..${commit}`)
  const all = log
    .split(COMMIT)
    .slice(1)
    .map((block) => {
      const [hash = '', subject = '', body = '', parents = '', files = ''] = block.split(PART)
      const changed = [...linesOf(files), ...(deviations.get(hash) ?? [])]
      const only = (which: (file: string) => boolean): boolean => changed.length > 0 && changed.every(which)
      return {
        ...{ hash, subject, body, parents: parents.split(' ').filter(Boolean) },
        ...{ isText: only(isMarkdown), isPlan: only(isDocument), isUpkeep: only(isUpkeep) },
        isHarmless: changed.every(isDocumentOrTest)
      }
    })
  return { changes: all.filter((one) => !one.isUpkeep), upkeep: all.filter((one) => one.isUpkeep) }
}

const lowered = (one: Named): Named => ({
  ...one,
  id: one.id.toLowerCase(),
  ...(one.title && { title: one.title.toLowerCase() })
})

const mentionsIn = (changes: readonly Change[], isArea: (area: string) => boolean): Mention[] =>
  changes.flatMap(({ hash, subject, body, isText, isPlan, isHarmless }) =>
    [...namedTickets(subject, body), ...looselyNamed(subject, body, isArea)].map((one) => ({
      ...lowered(one),
      ...{ hash, isText, isPlan, isHarmless }
    }))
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
/** Was in Status und Stufe eines offenen Tickets steht. */
const OPEN: ReadonlySet<string> = new Set([
  ...triageStatuses.filter((one) => one !== 'wontfix' && one !== 'resolved'),
  ...['backlog', 'inbox', 'clarify', 'ready']
])
/** Ob das Ticket offen ist: Jedes Wort in Status und Stufe sagt es, und mindestens eines steht da. Ein unbekanntes belegt nichts. */
export function isSurelyOpen({ ticket }: TicketFile): boolean {
  const words = [ticket?.status, ticket?.stage].filter(Boolean)
  return words.length > 0 && words.every((one) => one && OPEN.has(one))
}
/** Ob das Ticket laut Stufe oder Status gebaut oder geschlossen ist. */
export const isBuilt = ({ ticket }: TicketFile): boolean =>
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

/** Die Tickets im Stand `commit`, auch einem Branch, gesucht ohne Groß- und Kleinschreibung: Im Betreff steht auch einmal `Kasse/05`. */
export function boardAt(root: string, commit: string) {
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

/**
 * Ob ein Commit die Nummer nennt, ohne dass der Bereich feststeht: `12 gemergt`, oder `befunde-kasse-05` für `kasse/05`, solange es
 * keinen Bereich `befunde-kasse` gibt.
 */
function isBeside(one: Mention, id: string, board: Board): boolean {
  const { feature = '', number } = splitBlockerId(one.id)
  if (feature === ANY_AREA) return id.endsWith(`/${number}`)
  return one.isBranch && one.id.endsWith(`-${id}`) && !board.hasArea(feature)
}

/** Commits mit ihren Nennungen; `upkeep` sind jene, die nur Tickets und Pläne ändern. */
interface Mentions {
  mentions: readonly Mention[]
  upkeep: readonly Mention[]
}

interface Found extends Pick<Change, 'hash' | 'isHarmless'> {
  trace: Trace
}

/** Was eine Nennung nebenbei sagt; `isDocument`: Das Ticket bringt selbst nur Text. */
const asideIn = ({ isPlan, brings }: Mention, isDocument: boolean): Trace =>
  isPlan && !brings && !isDocument ? 'nur im Text' : 'genannt'

/** Was die Commits über ein Ticket sagen, je Nennung, und was seine Stufe sagt; `undefined`, wenn der Name keines ist. */
function tracesOf(text: string, { mentions, upkeep }: Mentions, board: Board) {
  const name = nameOf(text.toLowerCase())
  if (!name) return undefined
  const { id } = name
  const title = name.file?.replace(/\.md$/u, '')
  const files = board.filesOf(id)
  const titles = files.map((one) => one.title)
  const meant = files.filter((one) => !title || one.title === title)
  // Ein Commit, der nur Text ändert, baut nur, was Text bringen soll; sonst nennt er das Ticket höchstens.
  const isDocument = meant.some(({ ticket }) => ticket && isDocumentTicket(ticket))
  const traces = [...mentions, ...(isDocument ? upkeep : [])].flatMap((one): Found[] => {
    const { hash, isHarmless } = one
    const named = asideIn(one, isDocument)
    if (one.id !== id) return !one.isNoted && isBeside(one, id, board) ? [{ trace: named, hash, isHarmless }] : []
    const same = meansSame(one.title, title, titles)
    const counts = one.brings && (isDocument || !one.isText)
    return [{ trace: counts || same === 'nicht zu finden' ? same : named, hash, isHarmless }]
  })
  return { traces, stage: byStage(files, title) }
}

function traceOf(text: string, told: Mentions, board: Board): ReturnType<Evidence['traceOf']> {
  const found = tracesOf(text, told, board)
  if (!found) return { trace: 'kein Ticket', commits: [], code: [] }
  const { traces, stage } = found
  const trace = (['gebaut', 'unklar', 'genannt', 'nur im Text'] as const).find(
    (one) => stage === one || traces.some((each) => each.trace === one)
  )
  if (!trace) return { trace: 'nicht zu finden', commits: [], code: [] }
  const own = traces.filter((one) => one.trace === trace)
  const hashes = (from: readonly Found[]): string[] => [...new Set(from.map(({ hash }) => hash))]
  return { trace, commits: hashes(own), code: hashes(own.filter(({ isHarmless }) => !isHarmless)) }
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

interface Read {
  changes: readonly Change[]
  told: Mentions
  board: Board
  tickets: ReturnType<typeof ticketsOf>
  known: Known
  fetchesOnly: FetchesOnly
  git: Git
  base: string
  commit: string
}

/** Ob eine Lesart genau ein Ticket aus `names` meint. Kommen mehrere Tickets mit der Nummer infrage, belegt sie keines davon. */
function plannedIn(names: readonly string[], board: Board): (one: Named) => boolean {
  const planned = grouped(
    names.flatMap((name) => nameOf(name.toLowerCase()) ?? []),
    ({ id }) => id
  )
  const titles = new Map([...planned.keys()].map((id) => [id, board.filesOf(id).map(({ title }) => title)]))
  return (one) => {
    const { id, title } = lowered(one)
    const isMeant = (file: string | undefined): boolean =>
      meansSame(title, file?.replace(/\.md$/u, ''), titles.get(id) ?? []) === 'gebaut'
    return (planned.get(id) ?? []).some(({ file }) => isMeant(file))
  }
}

/**
 * Ob ein Commit zu einem Paket gehört; dann muss dessen Urteil ihn decken. Er steht dort als Merge, oder er bringt eines der Tickets und
 * daneben keines, das in keinem steht. Bleibt offen, welches von mehreren Tickets mit derselben Nummer er bringt, gehört er zu keinem.
 */
function ownedIn({ changes, told, board, tickets: { isArea }, known: { tickets, merges } }: Read) {
  const isPlanned = plannedIn(tickets, board)
  const isStrange = ({ readings, isMerged }: Brought): boolean => {
    const sure = readings.filter(({ isBranch }) => !isBranch)
    if (sure.length) return !sure.every(isPlanned)
    // `kasse-05-2` hat mehrere Lesarten: Eine, die passt, genügt. Im Satz kann das Wort auch etwas anderes sein, wie `REL-147`.
    const isTicket = isMerged || readings.some(({ id }) => isArea(splitBlockerId(id).feature?.toLowerCase() ?? ''))
    return isTicket && !readings.some(isPlanned)
  }
  const strange = new Set(changes.flatMap(({ hash, subject }) => (broughtIn(subject).some(isStrange) ? hash : [])))
  const bringing = new Set(
    tickets
      .flatMap((name) => tracesOf(name, told, board)?.traces ?? [])
      .flatMap(({ trace, hash }) => (trace === 'gebaut' ? hash : []))
  )
  return (hash: string): boolean => merges.has(hash) || (bringing.has(hash) && !strange.has(hash))
}

/** Ob ein Commit das Paket nennt, ohne dass der Betreff damit beginnt: seinen Namen im Betreff oder irgendwo einen seiner Befunde. */
function namesLoosely({ subject, body }: Change, { id, tickets, findings }: Sought, read: Read): boolean {
  const { isTicket } = read.tickets
  const ids = new Set([...idsIn(subject), ...idsIn(body)])
  if (findings.some((one) => ids.has(sameId(one)))) return true
  if (namesInside(wholeWordsIn(subject, isTicket), id, read.known.packages)) return true
  // Weiß niemand, welche Tickets das Paket hat, könnte eines aus dem Bereich mit seinem Namen dazugehören.
  return !tickets.length && areasIn(subject, isTicket).includes(sameId(id))
}

/**
 * Was nach `since` am Paket kam. `ignored` sind die Commits, die es laut Eintrag nur nennen: Lose genannt zählen sie nicht, laut Betreff
 * gebracht nur dann nicht, wenn sie höchstens Dokumente und Tests ändern.
 */
function laterThan(read: Read, ignored: ReadonlySet<string>, since: string, pack: Sought): Later {
  const { changes, told, board, tickets, fetchesOnly, git, commit } = read
  const all = new Set(git.lines('rev-list', `${since}..${commit}`))
  const isLater = ({ hash }: { hash: string }): boolean => all.has(hash) && !fetchesOnly(hash, (from) => !all.has(from))
  const mentions = { mentions: told.mentions.filter(isLater), upkeep: told.upkeep.filter(isLater) }
  const traces = pack.tickets.flatMap((name) => tracesOf(name, mentions, board)?.traces ?? [])
  const having = (...which: Trace[]) =>
    new Set(traces.flatMap(({ trace, hash }) => (which.includes(trace) ? hash : [])))
  const [building, naming] = [having('gebaut', 'unklar'), having('genannt', 'nur im Text')]
  const id = sameId(pack.id)
  const later = changes.filter(isLater)
  // Tickets, die selbst nur Text bringen, kommen auch in Commits, die sonst nicht zählen.
  const upkeep = [...building].filter((hash) => !ignored.has(hash) && !later.some((one) => one.hash === hash))
  const isBrought = ({ hash, subject }: Change): boolean =>
    building.has(hash) || packagesIn(subject, tickets.isTicket).includes(id)
  const brought = later.filter((one) => isBrought(one) && !(ignored.has(one.hash) && one.isHarmless))
  const named = later.filter(
    (one) => !ignored.has(one.hash) && !isBrought(one) && (naming.has(one.hash) || namesLoosely(one, pack, read))
  )
  return {
    entered: pack.merges.filter((hash) => isLater({ hash })),
    brought: [...brought.map(({ hash }) => hash), ...upkeep],
    named: named.flatMap(({ hash, isPlan }) => (isPlan ? [] : hash)),
    text: named.flatMap(({ hash, isPlan }) => (isPlan ? hash : []))
  }
}

/** Beantwortet jede Frage aus den gelesenen Commits; `ignored` sind die, die das Paket laut Eintrag nur nennen. */
function answers(read: Read, ignored: ReadonlySet<string> = new Set()): Evidence {
  const { changes, told, board, tickets, known } = read
  const { isTicket } = tickets
  const kept = changes.filter(({ hash }) => !ignored.has(hash))
  // Wer Code unter dem Namen des Tickets oder Pakets bringt, nennt es nicht nur.
  const counted = changes.filter(({ hash, isHarmless }) => !ignored.has(hash) || !isHarmless)
  const mentioned = (all: readonly Mention[]): Mention[] =>
    all
      .map((one) => (ignored.has(one.hash) ? { ...one, isNoted: true } : one))
      .filter(({ isNoted, brings, isHarmless }) => !isNoted || (brings && !isHarmless))
  const mentions = { mentions: mentioned(told.mentions), upkeep: mentioned(told.upkeep) }
  const areas = new Set(counted.flatMap(({ subject }) => areasIn(subject, isTicket)))
  const byIds = grouped(
    kept.flatMap((one) => [...new Set([one.subject, one.body].flatMap(idsIn))].map((id) => ({ id, one }))),
    ({ id }) => id
  )
  const readings = counted.map(({ hash, subject }) => ({
    ...{ hash, packages: new Set(packagesIn(subject, isTicket)) },
    words: ignored.has(hash) ? [] : wholeWordsIn(subject, isTicket)
  }))
  return {
    traceOf: (name) => traceOf(name, mentions, board),
    findingIn(id) {
      const found = (byIds.get(sameId(id)) ?? []).map(({ one }) => one)
      const hashes = (from: readonly Change[]): string[] => from.map(({ hash }) => hash)
      return { commits: hashes(found), code: hashes(found.filter(({ isHarmless }) => !isHarmless)) }
    },
    packageIn: (id, anyWord) =>
      readings
        .filter((one) => one.packages.has(sameId(id)) || (anyWord && namesInside(one.words, id, known.packages)))
        .map(({ hash }) => hash),
    namesArea: (id) => areas.has(sameId(id)),
    nameless: () => kept.find((one) => PULL_REQUEST.test(one.subject) && !namesTicket(one, tickets))?.hash,
    without: (commits) => answers(read, new Set([...ignored, ...commits])),
    laterThan: (since, pack) => laterThan(read, ignored, since, pack),
    withoutPackage: () =>
      codeWithoutPackage({
        ...read,
        settled: [read.base, ...known.cuts],
        isOwned: ownedIn(read)
      })
  }
}

/**
 * Liest die Commits von `base` bis `commit` einmal und beantwortet daraus jede Frage zu einem Paket.
 */
export function evidenceIn(
  root: string,
  git: Git,
  { base, commit, known }: { base: string; commit: string; known: Known }
): Evidence {
  const { changes, upkeep } = changesSince(git, base, commit)
  const board = boardAt(root, commit)
  const tickets = ticketsOf(board, known.planned)
  const told = { mentions: mentionsIn(changes, tickets.isArea), upkeep: mentionsIn(upkeep, tickets.isArea) }
  return answers({ changes, told, board, tickets, known, fetchesOnly: fetchesOnlyIn(git, changes), git, base, commit })
}
