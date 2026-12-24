// Der Stand des Projekts aus Epics, Bereichen, Tickets, Merges und offenen Pull Requests. Reine Auswertung, damit
// derselbe Bestand immer dasselbe ergibt; gelesen wird in lesen.ts, geschrieben wird der Text in ausgabe.ts.
import { columnOf, reviewColumn } from '../../src/shared/workflow/board.ts'
import type { Feature, Ticket, WorkflowConfig } from '../../src/shared/workflow/model.ts'
import { featuresInPriority } from '../../src/shared/workflow/priority.ts'
import type { Verweis, Vorhaben } from './dokumente.ts'

export type Bereich = Pick<Feature, 'id' | 'title' | 'epic'>
export type TicketStand = Pick<Ticket, 'path' | 'feature' | 'title' | 'status' | 'stage'>

export interface Merge {
  pr: number
  titel: string
  tag: string
  /** Die Bereiche, deren Dateien der Merge geändert hat, der mit den meisten zuerst. */
  bereiche: string[]
  /** Der erste Absatz aus „Worum es geht“, leer ohne Datensatz. */
  worum: string
}

export interface OffenerPr {
  pr: number
  titel: string
  stufe: string
  entwurf: boolean
  labels: string[]
  bereiche: string[]
}

export interface Bestand {
  config: WorkflowConfig
  bereiche: Bereich[]
  tickets: TicketStand[]
  merges: Merge[]
  /** `undefined`: GitHub hat nicht geantwortet. */
  offen: OffenerPr[] | undefined
  roadmap: Vorhaben[]
}

interface Ausschnitt {
  merges: Merge[]
  offen: OffenerPr[]
  /** Tickets je Spalte, in der Reihenfolge des Boards, ohne leere Spalten. */
  spalten: { titel: string; anzahl: number }[]
}

export interface Gruppe extends Ausschnitt {
  titel: string
}

export interface VorhabenStand extends Ausschnitt {
  vorhaben: Vorhaben
}

const beruehrt = (bereiche: readonly string[], gesucht: ReadonlySet<string>): boolean =>
  bereiche.some((id) => gesucht.has(id))

function ausschnitt(bestand: Bestand, bereiche: ReadonlySet<string>, prs: ReadonlySet<number>): Ausschnitt {
  const { config } = bestand
  const tickets = bestand.tickets.filter(({ feature }) => bereiche.has(feature))
  const spalten = config.columns
    .map(({ id, title }) => ({ titel: title, anzahl: tickets.filter((t) => columnOf(t, config) === id).length }))
    .filter(({ anzahl }) => anzahl)
  const passt = (pr: { pr: number; bereiche: string[] }) => prs.has(pr.pr) || beruehrt(pr.bereiche, bereiche)
  return { merges: bestand.merges.filter(passt), offen: (bestand.offen ?? []).filter(passt), spalten }
}

/**
 * Je Epic ein Ausschnitt, in der Reihenfolge des Feature Backlogs, danach die Bereiche ohne Epic. Ein Pull Request steht
 * nur dort, wo sein erster Bereich hingehört, damit er nicht mehrfach zählt.
 */
export function nachEpic(bestand: Bestand): Gruppe[] {
  const epics = [...bestand.config.epics, { id: '', title: 'Ohne Epic' }]
  const epicVon = new Map(bestand.bereiche.map(({ id, epic }) => [id, epic]))
  const bekannt = new Set(epics.map(({ id }) => id))
  const heimat = ({ bereiche }: { bereiche: string[] }): string => {
    const epic = epicVon.get(bereiche[0] ?? '') ?? ''
    return bekannt.has(epic) ? epic : ''
  }
  return epics.map(({ id, title }) => {
    const eigene = new Set(featuresInPriority(bestand.bereiche, id, bestand.config).map((bereich) => bereich.id))
    return {
      titel: title,
      merges: bestand.merges.filter((merge) => heimat(merge) === id),
      offen: (bestand.offen ?? []).filter((pr) => heimat(pr) === id),
      spalten: ausschnitt(bestand, eigene, new Set()).spalten
    }
  })
}

/** Die Bereiche hinter den Verweisen eines Vorhabens; ein Epic steht für alle seine Bereiche. */
export function bereicheVon(verweise: readonly Verweis[], bereiche: readonly Bereich[]): Set<string> {
  return new Set(
    verweise.flatMap(({ art, id }) => {
      if (art === 'pr') return []
      return art === 'bereich' ? [id] : bereiche.filter(({ epic }) => epic === id).map((bereich) => bereich.id)
    })
  )
}

export function nachVorhaben(bestand: Bestand): VorhabenStand[] {
  return bestand.roadmap.map((vorhaben) => {
    const prs = new Set(vorhaben.verweise.flatMap((v) => (v.art === 'pr' ? [v.id] : [])))
    return { vorhaben, ...ausschnitt(bestand, bereicheVon(vorhaben.verweise, bestand.bereiche), prs) }
  })
}

export interface Wartendes {
  vorschlaege: Vorhaben[]
  imReview: OffenerPr[]
  blockiert: OffenerPr[]
  /** Rückfragen in den Bereichen, an denen gerade gearbeitet wird (Horizont „Jetzt“). */
  rueckfragen: TicketStand[]
  /** Alle übrigen Rückfragen, nur als Zahl. */
  weitereRueckfragen: number
  /** Gebaute Tickets, die nur der Nutzer schließen kann, je Bereich, der größte Stapel zuerst. */
  abnahme: { bereich: string; anzahl: number }[]
}

function stapel({ tickets, config }: Bestand): Wartendes['abnahme'] {
  const spalte = reviewColumn(config)?.id
  const anzahl = new Map<string, number>()
  for (const ticket of tickets)
    if (spalte && columnOf(ticket, config) === spalte) anzahl.set(ticket.feature, (anzahl.get(ticket.feature) ?? 0) + 1)
  return [...anzahl].map(([bereich, n]) => ({ bereich, anzahl: n })).sort((a, b) => b.anzahl - a.anzahl)
}

/** Was auf den Nutzer wartet. */
export function wartet(bestand: Bestand): Wartendes {
  const { roadmap, offen = [], tickets, bereiche } = bestand
  const jetzt = bereicheVon(
    roadmap.filter(({ horizont }) => horizont === 'Jetzt').flatMap(({ verweise }) => verweise),
    bereiche
  )
  const fragen = tickets.filter(({ status }) => status === 'needs-info')
  const rueckfragen = fragen.filter(({ feature }) => jetzt.has(feature))
  const blockiert = offen.filter(({ labels }) => labels.includes('blocked'))
  return {
    vorschlaege: roadmap.filter(({ entschieden }) => !entschieden),
    imReview: offen.filter((pr) => pr.stufe === 'in-review' && !blockiert.includes(pr)),
    blockiert,
    rueckfragen,
    weitereRueckfragen: fragen.length - rueckfragen.length,
    abnahme: stapel(bestand)
  }
}
