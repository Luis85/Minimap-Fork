/**
 * Welche offenen P0 und P1 den Schnitt aufhalten. Einer, der schon in `main` steckt und dort ein eigenes offenes Ticket hat, hält ihn
 * nicht auf, wenn das Vorhaben es so vereinbart hat; dann steht er namentlich im Ergebnis. Was nur im Titel steht, zählt nie.
 */
import { severe } from '../leitstand/befunde.ts'
import type { Finding } from '../leitstand/schema.ts'
import { nameOf } from '../leitstand/zaehlen.ts'
import { isOpenWork } from '../../src/shared/workflow/board.ts'
import { holdingIn, type RunState } from './laufdateien.ts'
import { boardAt } from './tickets-im-schnitt.ts'

/** Wo die Tickets gesucht werden: zuerst im Schnitt, dann auf den Branches, die die Laufdateien nennen. */
type Place = readonly [name: string, board: () => ReturnType<typeof boardAt>]

const placesOf = (root: string, commit: string, branches: readonly string[]): Place[] =>
  [commit, ...branches].map((ref) => {
    let board: ReturnType<typeof boardAt> | undefined
    return [ref === commit ? 'im Schnitt' : `auf ${ref}`, () => (board ??= boardAt(root, ref))]
  })

/** Wo das Ticket offen steht, oder warum es nicht zählt. */
function openAt(text: string, places: readonly Place[]): { place: string } | { why: string } {
  const { id, file } = nameOf(text.toLowerCase()) ?? {}
  if (!id) return { why: `„${text}“ ist kein Ticket` }
  const title = file?.replace(/\.md$/u, '')
  const found = places.flatMap(([place, board]) =>
    board()
      .filesOf(id)
      .filter((one) => !title || one.title === title)
      .map(({ ticket }) => ({ place, isOpen: !!ticket && isOpenWork(ticket) }))
  )
  const open = found.find(({ isOpen }) => isOpen)
  if (open) return open
  return {
    why: `das Ticket ${text} ${found.length ? 'ist geschlossen' : 'gibt es weder im Schnitt noch auf einem Branch der Laufdateien'}`
  }
}

const named = ({ id, severity, title }: Finding): string => [severity, id, title].filter(Boolean).join(' ')

interface Sorted {
  /** Sie halten auf; `text` nennt sie und, wenn einer in `main` stecken soll, warum das nicht zählt. */
  holding: { finding: Finding; text: string }[]
  /** Sie halten nach Vereinbarung nicht auf, je mit Ticket. */
  inMain: string[]
}

export function sortFindings(root: string, commit: string, run: RunState): Sorted {
  const places = placesOf(root, commit, run.branches)
  const sorted: Sorted = { holding: [], inMain: [] }
  for (const finding of holdingIn(run)) {
    const { inMain } = finding
    const text = named(finding)
    // Ohne gültige Schwere weiß niemand, was für ein Befund es ist: Er hält auf.
    if (!inMain || !severe(finding)) {
      sorted.holding.push({ finding, text })
      continue
    }
    const ticket = openAt(inMain, places)
    if (run.allowsInMain && 'place' in ticket) sorted.inMain.push(`${text}, Ticket ${inMain} ${ticket.place}`)
    else {
      const why =
        'why' in ticket ? ticket.why : `Ticket ${inMain}, aber das Vorhaben vereinbart es nicht (inMainFindings)`
      sorted.holding.push({ finding, text: `${text} (${why})` })
    }
  }
  return sorted
}
