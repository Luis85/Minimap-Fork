/**
 * Welche P0 und P1 am Commit des Schnitts offen sind, auch wenn sie heute erledigt sind. Einer, der schon in `main` steckt und dort ein
 * eigenes offenes Ticket hat, hält ihn nicht auf, wenn das Vorhaben es so vereinbart hat und der Schnitt das Ticket nicht selbst baut;
 * dann steht er namentlich im Ergebnis. Was nur im Titel steht, zählt nie.
 */
import { severe } from '../leitstand/befunde.ts'
import type { Finding } from '../leitstand/schema.ts'
import { grouped } from '../leitstand/vereinen.ts'
import { nameOf } from '../leitstand/zaehlen.ts'
import { holdingIn, type RunState } from './laufdateien.ts'
import type { Git } from './git.ts'
import { boardAt, type Evidence, isBuilt, isSurelyOpen } from './tickets-im-schnitt.ts'
import { HARMLESS, mergesIn, namedIn, type RunPack, shorts, soughtTickets } from './urteil-im-schnitt.ts'

/** Wo die Tickets gesucht werden: zuerst im Schnitt, dann auf den Branches, die die Laufdateien nennen. */
interface Places {
  boards: (readonly [name: string, board: () => ReturnType<typeof boardAt>])[]
  /** Branches, die Git hier nicht kennt: Dort könnte das Ticket geschlossen sein. */
  unknown: string[]
}

const IN_CUT = 'im Schnitt'

function placesOf(root: string, { git, commit }: Cut, branches: readonly string[]): Places {
  const isKnown = (ref: string): boolean => git.commit(ref) !== undefined
  const boards = [commit, ...branches.filter(isKnown)].map((ref) => {
    let board: ReturnType<typeof boardAt> | undefined
    return [ref === commit ? IN_CUT : `auf ${ref}`, () => (board ??= boardAt(root, ref))] as const
  })
  return { boards, unknown: branches.filter((ref) => !isKnown(ref)) }
}

interface Name {
  id: string
  /** Mit dem Namen dahinter, `09-bon`, wenn einer dasteht. */
  title: string | undefined
}

function ticketIn(text: string): Name | undefined {
  const { id, file } = nameOf(text.toLowerCase()) ?? {}
  return id ? { id, title: file?.replace(/\.md$/u, '') } : undefined
}

/** Wo das Ticket eines Fehlers aus `main` offen steht, warum es ihn nicht ausnimmt oder warum das nicht zu sehen ist. */
type Exemption = { place: string } | { why: string } | { doubt: string }

const GIVEN_UP: ReadonlySet<string> = new Set(['wontfix', 'archived'])
const isDone = (one: ReturnType<ReturnType<typeof boardAt>['filesOf']>[number]): boolean =>
  !one.ticket || GIVEN_UP.has(one.ticket.status) || isBuilt(one)

/** Jede Datei, die das Ticket meinen kann, je mit ihrem Ort. */
const filesOf = ({ id, title }: Name, { boards }: Places) =>
  boards
    .flatMap(([place, board]) =>
      board()
        .filesOf(id)
        .map((one) => ({ place, ...one }))
    )
    .filter((one) => !title || one.title === title)

/** Ob keine der Dateien geschlossen und jede sicher offen ist; sonst, was dagegen spricht. */
function closedIn(text: string, files: ReturnType<typeof filesOf>): Exclude<Exemption, { place: string }> | undefined {
  const closed = files.find(isDone)
  if (closed) return { why: `${text} ist ${closed.place} geschlossen oder gebaut` }
  const strange = files.find((one) => !isSurelyOpen(one))
  if (!strange) return undefined
  const word = [strange.ticket?.status, strange.ticket?.stage].filter(Boolean).join(', ') || 'fehlt'
  return {
    doubt: `ob ${text} offen ist, ist ${strange.place} nicht zu sehen (Status: ${word}); gib ihm dort einen offenen Status`
  }
}

/** Was fehlt, weil Git hier nicht jeden Branch der Laufdateien kennt; leer, wenn es alle kennt. */
const unseenIn = ({ unknown }: Places): string =>
  unknown.length
    ? `${unknown.join(', ')} kennt Git hier nicht. Erst git fetch, oder nimm den Branch aus der Laufdatei`
    : ''

/**
 * Wo das Ticket offen steht, oder warum es nicht zählt. Steht es im Schnitt, gilt nur dessen Stand; sonst muss es auf jedem Branch
 * offen sein, der es kennt. Kam die Behebung erst nach dem Schnitt (`isFixedLater`), hat sie es dort geschlossen; das sagt nichts über ihn.
 */
function openAt(name: Name, places: Places, isFixedLater: boolean): Exemption {
  const found = filesOf(name, places)
  const titles = [...new Set(found.map((one) => one.title))].toSorted()
  if (titles.length > 1)
    return { why: `mehrere Tickets tragen die Nummer ${name.id} (${titles.join(', ')}); nenne den ganzen Namen` }
  const [first] = found
  const text = `das Ticket ${name.title ? `${name.id.replace(/\/.*$/u, '')}/${name.title}` : name.id}`
  const unseen = unseenIn(places)
  if (!first)
    return {
      why: [`${text} gibt es weder im Schnitt noch auf einem Branch der Laufdateien`, unseen].filter(Boolean).join('; ')
    }
  const { place } = first
  if (place === IN_CUT) return closedIn(text, [first]) ?? { place }
  if (isFixedLater) return { place }
  const against = closedIn(text, found)
  if (against) return against
  return unseen ? { doubt: `ob ${text} überall offen ist, ist nicht zu sehen: ${unseen}` } : { place }
}

/** Der Schnitt, wie Git ihn zeigt. */
interface Cut {
  git: Git
  commit: string
  evidence: Evidence
}

/** Ob das Paket dieses Ticket in den Schnitt bringt: Es steckt darin, und das Ticket hat keine Merges, die alle erst später kommen. */
function brings({ git, commit }: Cut, pack: RunPack, { id, title }: Name): boolean {
  const tickets = pack.tickets?.length ? pack.tickets : soughtTickets(pack)
  const own = tickets.filter((one) => {
    const name = ticketIn(typeof one === 'string' ? one : one.id)
    return name?.id === id && (!title || !name.title || name.title === title)
  })
  if (!own.length || !mergesIn(git, commit, pack).inside.length) return false
  return own.some((one) => {
    const merges = typeof one === 'string' ? [] : one.merges
    const known = merges.map((each) => git.commit(each))
    // Kennt Git einen Merge nicht, könnte er darin stecken.
    return !merges.length || known.some((each) => !each || git.contains(commit, each))
  })
}

/** Wohin die Commits kommen, die das Ticket nur nennen; ohne Paket am Befund gibt es dafür keinen Ort. */
const wayTo = (home: Pick<RunPack, 'id'> | undefined): string =>
  home ? ` am Paket ${home.id} unter namedOnly ein` : ' dort unter namedOnly ein'

/** Warum der Schnitt den Fehler selbst behebt oder beheben könnte; dann ist er nicht mehr der aus `main`. */
function builtHere(text: string, name: Name, finding: Finding, { cut, run }: Question) {
  const { packages } = run.state
  const pack = packages.find((one) => brings(cut, one, name))
  if (pack) return { why: `das Ticket ${text} gehört zum Paket ${pack.id}, das im Schnitt steckt` }
  const home = packages.find((one) => one.id === finding.package)
  const way = wayTo(home)
  const lacks = home ? '' : 'Dem Befund fehlt sein Paket (package). '
  const evidence = cut.evidence.without(home ? namedIn(cut.git, home) : [])
  const { trace, commits, code } = evidence.traceOf(text)
  if (trace === 'gebaut' || trace === 'unklar') {
    const how = code.length ? '' : `. ${lacks}${HARMLESS}${way}`
    return { why: `das Ticket ${text} zählt nicht, im Schnitt bringt es schon ein Commit (${shorts(commits)})${how}` }
  }
  const naming = [...new Set([...code, ...evidence.findingIn(finding.id).code])]
  if (!naming.length) return undefined
  return {
    doubt: `${shorts(naming)} nennen ${text} oder ${finding.id} und ändern Code, ob sie den Fehler beheben, ist nicht zu sehen. ${lacks}Tun sie es nicht, trag sie${way}`
  }
}

interface Question {
  cut: Cut
  places: Places
  run: RunState
}

/** Welche Commits einen Befund beheben sollen, wie die Dateien sie nennen, und ob das Review ihn damit geschlossen hat. */
interface Fix {
  commits: readonly string[]
  isClosed: boolean
}

/** Die Commits der Behebung, voll, und ein Satz zu denen, die Git nicht kennt: Ob sie im Schnitt stecken, ist nicht zu sehen. */
function fixesIn(git: Git, commits: readonly string[]): { fixes: string[]; strange: string } {
  const strange = commits.filter((one) => !git.commit(one))
  return {
    fixes: commits.flatMap((one) => git.commit(one) ?? []),
    strange: strange.length ? `den Commit seiner Behebung kennt Git hier nicht: ${strange.join(', ')}` : ''
  }
}

/** Ob das Ticket den Befund ausnimmt. */
function byTicket(text: string, finding: Finding, fix: Fix, question: Question): Exemption {
  const { git, commit } = question.cut
  const name = ticketIn(text)
  if (!name) return { why: `„${text}“ ist kein Ticket` }
  const { fixes, strange } = fixesIn(git, fix.commits)
  const inside = fixes.filter((one) => git.contains(commit, one))
  if (inside.length) return { why: `${shorts(inside)} soll ihn beheben und steckt schon im Schnitt, ungeprüft` }
  const isFixedLater = fix.isClosed && fixes.length > 0
  const open = openAt(name, question.places, isFixedLater)
  if ('why' in open) return open
  const built = builtHere(text, name, finding, question) ?? (strange ? { doubt: strange } : open)
  if (!('place' in built) || !isFixedLater) return built
  return { place: `${built.place}, seither behoben: ${shorts(fixes)}` }
}

type Known = RunState['closed'][number] | ReturnType<typeof holdingIn>[number]

/** Ob ein Fehler ausgenommen ist, weil er schon in `main` steckt; `undefined`, wenn das niemand sagt. */
function exemptionOf(finding: Known, fix: Fix, question: Question): Exemption | undefined {
  const { inMain, isInMainDisputed } = finding
  if (isInMainDisputed) return { why: 'nicht jede Datei, die ihn mit Stufe nennt, nennt dasselbe Ticket (inMain)' }
  if (!inMain) return undefined
  // Ohne gültige Stufe weiß niemand, was für ein Befund es ist.
  if (!severe(finding)) return { why: 'inMain gilt nur für P0 und P1' }
  const found = byTicket(inMain, finding, fix, question)
  if ('why' in found || question.run.allowsInMain) return found
  return { why: `Ticket ${inMain}, aber das Vorhaben vereinbart es nicht (inMainFindings)` }
}

/** Was am Commit des Schnitts an einem Befund hängt: Er ist dort offen (`why`), oder es ist nicht zu sehen (`doubt`). */
type Standing = { why?: string } | { doubt: string }

/** Ob ein geschlossener Befund auch am Schnitt schon behoben ist; dann `undefined`. */
function standingOf({ git, commit }: Cut, fixedBy: readonly string[]): Standing | undefined {
  if (!fixedBy.length)
    return { doubt: 'erledigt ohne den Commit der Behebung; das Review trägt ihn am Befund ein (commit)' }
  const { fixes, strange } = fixesIn(git, fixedBy)
  if (strange) return { doubt: strange }
  const outside = fixes.filter((one) => !git.contains(commit, one))
  return outside.length ? { why: `erst nach dem Schnitt behoben: ${shorts(outside)}` } : undefined
}

const named = ({ id, severity, title }: Finding): string => [severity, id, title].filter(Boolean).join(' ')

/** Ein P0 oder P1, der am Commit des Schnitts offen ist, oder von dem das nicht zu sehen ist. */
export interface Held {
  finding: Finding
  /** Stufe, Kennung und Titel. */
  name: string
  /** Warum er noch offen ist oder was nicht zu sehen ist; leer, wenn er es heute noch ist. */
  note: string
  isOpen: boolean
  /** Er steckt laut Laufdatei schon in `main` und damit in jedem Schnitt, gleich wo sein Paket steckt. */
  isEverywhere: boolean
}

interface Sorted {
  holding: Held[]
  /** Sie halten nach Vereinbarung nicht auf, je mit Ticket. */
  inMain: string[]
  /** Ihre Behebung steckt im Schnitt, aber welche es ist, sagt nur, wer sie gebaut hat. */
  unconfirmed: string[]
}

function heldBy(
  finding: Known,
  standing: Standing,
  exemption: Exclude<Exemption, { place: string }> | undefined
): Held {
  const parts = [standing, exemption ?? {}]
  const notes = parts.flatMap((one) => ('doubt' in one ? one.doubt : (one.why ?? [])))
  const isOpen = !('doubt' in standing) && !(exemption && 'doubt' in exemption)
  return { finding, name: named(finding), note: [...new Set(notes)].join('; '), isOpen, isEverywhere: !!exemption }
}

/** Die Befunde als Text; haben mehrere denselben Grund, steht er einmal davor. */
export const heldText = (held: readonly Held[]): string =>
  [...grouped(held, ({ note }) => note)]
    .map(([note, all]) => {
      const names = all.map(({ name }) => name).join('; ')
      if (!note) return names
      return all.length > 1 ? `${note}: ${names}` : `${names} (${note})`
    })
    .join('; ')

/** Jeder P0 und P1, der am Commit des Schnitts offen ist oder sein könnte: Es zählt der Stand dort, nicht der von heute. */
export function sortFindings(root: string, cut: Cut, run: RunState): Sorted {
  const question = { cut, places: placesOf(root, cut, run.branches), run }
  const sorted: Sorted = { holding: [], inMain: [], unconfirmed: [] }
  const closed = run.closed.flatMap((finding) => {
    const standing = standingOf(cut, finding.fixedBy)
    if (standing) return [{ finding, standing, fix: { commits: finding.fixedBy, isClosed: true } }]
    if (finding.isUnconfirmed) sorted.unconfirmed.push(`${named(finding)}, ${shorts(finding.fixedBy)}`)
    return []
  })
  const open = holdingIn(run).map((finding) => {
    const commits = [finding.commit].flatMap((one) => one || [])
    return { finding, standing: {}, fix: { commits, isClosed: false } }
  })
  for (const { finding, standing, fix } of [...open, ...closed]) {
    const exemption = exemptionOf(finding, fix, question)
    if (exemption && 'place' in exemption)
      sorted.inMain.push(`${named(finding)}, Ticket ${finding.inMain ?? ''} ${exemption.place}`)
    else sorted.holding.push(heldBy(finding, standing, exemption))
  }
  return sorted
}
