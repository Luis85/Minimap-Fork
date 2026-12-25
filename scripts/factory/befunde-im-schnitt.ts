/**
 * Welche offenen P0 und P1 den Schnitt aufhalten. Einer, der schon in `main` steckt und dort ein eigenes offenes Ticket hat, hält ihn
 * nicht auf, wenn das Vorhaben es so vereinbart hat und der Schnitt das Ticket nicht selbst baut; dann steht er namentlich im Ergebnis.
 * Was nur im Titel steht, zählt nie.
 */
import { severe } from '../leitstand/befunde.ts'
import type { Finding } from '../leitstand/schema.ts'
import { nameOf } from '../leitstand/zaehlen.ts'
import { isOpenWork } from '../../src/shared/workflow/board.ts'
import { holdingIn, type RunState } from './laufdateien.ts'
import type { Git } from './git.ts'
import { boardAt, type Evidence } from './tickets-im-schnitt.ts'
import { mergesIn, type RunPack, shorts } from './urteil-im-schnitt.ts'

/** Wo die Tickets gesucht werden: zuerst im Schnitt, dann auf den Branches, die die Laufdateien nennen. */
type Place = readonly [name: string, board: () => ReturnType<typeof boardAt>]

const IN_CUT = 'im Schnitt'

const placesOf = (root: string, commit: string, branches: readonly string[]): Place[] =>
  [commit, ...branches].map((ref) => {
    let board: ReturnType<typeof boardAt> | undefined
    return [ref === commit ? IN_CUT : `auf ${ref}`, () => (board ??= boardAt(root, ref))]
  })

interface Name {
  id: string
  /** Mit dem Namen dahinter, `09-bon`, wenn einer dasteht. */
  title: string | undefined
}

function ticketIn(text: string): Name | undefined {
  const { id, file } = nameOf(text.toLowerCase()) ?? {}
  return id ? { id, title: file?.replace(/\.md$/u, '') } : undefined
}

/**
 * Wo das Ticket offen steht, oder warum es nicht zählt. Steht es im Schnitt, gilt nur dessen Stand; sonst muss es auf jedem Branch
 * offen sein, der es kennt.
 */
function openAt({ id, title }: Name, places: readonly Place[]): { place: string } | { why: string } {
  const all = places.flatMap(([place, board]) =>
    board()
      .filesOf(id)
      .map((one) => ({ place, ...one }))
  )
  const found = title ? all.filter((one) => one.title === title) : all
  const titles = [...new Set(found.map((one) => one.title))].toSorted()
  if (titles.length > 1)
    return { why: `mehrere Tickets tragen die Nummer ${id} (${titles.join(', ')}); nenne den ganzen Namen` }
  const [first] = found
  const name = title ? `${id.replace(/\/.*$/u, '')}/${title}` : id
  if (!first) return { why: `das Ticket ${name} gibt es weder im Schnitt noch auf einem Branch der Laufdateien` }
  const valid = first.place === IN_CUT ? [first] : found
  const closed = valid.find(({ ticket }) => !ticket || !isOpenWork(ticket))
  return closed ? { why: `das Ticket ${name} ist ${closed.place} geschlossen` } : { place: first.place }
}

/** Der Schnitt, wie Git ihn zeigt. */
interface Cut {
  git: Git
  commit: string
  evidence: Evidence
}

/** Ob das Paket dieses Ticket in den Schnitt bringt: Es steckt darin, und das Ticket hat keine Merges, die alle erst später kommen. */
function brings({ git, commit }: Cut, pack: RunPack, { id, title }: Name): boolean {
  const own = (pack.tickets ?? []).filter((one) => {
    const name = ticketIn(typeof one === 'string' ? one : one.id)
    return name?.id === id && (!title || !name.title || name.title === title)
  })
  if (!own.length || !mergesIn(git, commit, pack)?.inside.length) return false
  return own.some((one) => {
    const merges = typeof one === 'string' ? [] : one.merges
    return !merges.length || merges.some((each) => git.contains(commit, git.commit(each) ?? each))
  })
}

/** Warum das Ticket zum Umbau gehört und nicht zu einem Fehler, der schon in `main` steckt. */
function builtHere(text: string, name: Name, cut: Cut, packages: readonly RunPack[]): string | undefined {
  const pack = packages.find((one) => brings(cut, one, name))
  if (pack) return `das Ticket ${text} gehört zum Paket ${pack.id}, das im Schnitt steckt`
  const { trace, commits } = cut.evidence.traceOf(text)
  if (!commits.length || (trace !== 'gebaut' && trace !== 'unklar')) return undefined
  return `das Ticket ${text} zählt nicht, im Schnitt bringt es schon ein Commit (${shorts(commits)})`
}

/** Wo das Ticket eines Fehlers aus `main` offen steht, oder warum es den Befund nicht ausnimmt. */
function inMainTicket(text: string, cut: Cut, places: readonly Place[], packages: readonly RunPack[]) {
  const name = ticketIn(text)
  if (!name) return { why: `„${text}“ ist kein Ticket` }
  const open = openAt(name, places)
  if ('why' in open) return open
  const why = builtHere(text, name, cut, packages)
  return why ? { why } : open
}

const named = ({ id, severity, title }: Finding): string => [severity, id, title].filter(Boolean).join(' ')

interface Sorted {
  /** Sie halten auf; `text` nennt sie und, wenn einer in `main` stecken soll, warum das nicht zählt. */
  holding: { finding: Finding; text: string }[]
  /** Sie halten nach Vereinbarung nicht auf, je mit Ticket. */
  inMain: string[]
}

export function sortFindings(root: string, cut: Cut, run: RunState): Sorted {
  const places = placesOf(root, cut.commit, run.branches)
  const sorted: Sorted = { holding: [], inMain: [] }
  for (const finding of holdingIn(run)) {
    const { inMain } = finding
    const text = named(finding)
    // Ohne gültige Schwere weiß niemand, was für ein Befund es ist: Er hält auf.
    if (!inMain || !severe(finding)) {
      sorted.holding.push({ finding, text })
      continue
    }
    const ticket = inMainTicket(inMain, cut, places, run.state.packages)
    if (run.allowsInMain && 'place' in ticket) sorted.inMain.push(`${text}, Ticket ${inMain} ${ticket.place}`)
    else {
      const why =
        'why' in ticket ? ticket.why : `Ticket ${inMain}, aber das Vorhaben vereinbart es nicht (inMainFindings)`
      sorted.holding.push({ finding, text: `${text} (${why})` })
    }
  }
  return sorted
}
