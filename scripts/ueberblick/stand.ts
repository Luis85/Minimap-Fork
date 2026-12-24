// Der Stand des Projekts aus Epics, Bereichen, Tickets, Merges und offenen Pull Requests. Reine Auswertung, damit
// derselbe Bestand immer dasselbe ergibt; gelesen wird in lesen.ts, geschrieben wird der Text in ausgabe.ts.
import { columnOf, reviewColumn } from '../../src/shared/workflow/board.ts'
import type { Feature, Ticket, WorkflowConfig } from '../../src/shared/workflow/model.ts'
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

/** Was eine Spalte des Boards bedeutet, unabhängig von ihrem Titel. `''`: keine der bekannten. */
export type Rolle = 'einordnen' | 'klaeren' | 'bereit' | 'bau' | 'abnahme' | 'fertig' | ''

function rolleVon(spalte: string, config: WorkflowConfig): Rolle {
  if (spalte === reviewColumn(config)?.id) return 'abnahme'
  const { mapping } = config
  const rollen: [string, Rolle][] = [
    [mapping.resolved, 'fertig'],
    [mapping['needs-triage'], 'einordnen'],
    [mapping['needs-info'], 'klaeren'],
    [mapping['ready-for-agent'], 'bereit'],
    [mapping.claimed, 'bau']
  ]
  return rollen.find(([id]) => id === spalte)?.[1] ?? ''
}

interface Ausschnitt {
  merges: Merge[]
  offen: OffenerPr[]
  /** Tickets je Spalte, in der Reihenfolge des Boards, ohne leere Spalten. */
  spalten: { titel: string; rolle: Rolle; anzahl: number }[]
}

export interface Gruppe extends Ausschnitt {
  titel: string
}

export interface VorhabenStand extends Ausschnitt {
  vorhaben: Vorhaben
}

function spaltenVon({ config, tickets }: Bestand, gehoertDazu: (bereich: string) => boolean): Ausschnitt['spalten'] {
  const eigene = tickets.filter(({ feature }) => gehoertDazu(feature)).map((ticket) => columnOf(ticket, config))
  return config.columns
    .map(({ id, title }) => ({
      titel: title,
      rolle: rolleVon(id, config),
      anzahl: eigene.filter((spalte) => spalte === id).length
    }))
    .filter(({ anzahl }) => anzahl)
}

/**
 * Je Epic ein Ausschnitt, in der Reihenfolge des Feature Backlogs, danach die Bereiche ohne Epic. Ein Pull Request zählt
 * hier wie bei den Vorhaben nur in seinem ersten Bereich, dem mit den meisten geänderten Dateien: Sonst zählte ein
 * Aufräumen quer durch alle Bereiche überall mit.
 */
export function nachEpic(bestand: Bestand): Gruppe[] {
  const epics = [...bestand.config.epics, { id: '', title: 'Ohne Epic' }]
  const bekannt = new Set(epics.map(({ id }) => id))
  const epicVon = new Map(bestand.bereiche.map(({ id, epic }) => [id, bekannt.has(epic) ? epic : '']))
  const heimat = ({ bereiche }: { bereiche: string[] }): string => epicVon.get(bereiche[0] ?? '') ?? ''
  return epics.map(({ id, title }) => ({
    titel: title,
    merges: bestand.merges.filter((merge) => heimat(merge) === id),
    offen: (bestand.offen ?? []).filter((pr) => heimat(pr) === id),
    spalten: spaltenVon(bestand, (bereich) => (epicVon.get(bereich) ?? '') === id)
  }))
}

/** Die Bereiche hinter den Verweisen eines Vorhabens; ein Epic steht für alle seine Bereiche. */
function bereicheVon(verweise: readonly Verweis[], bereiche: readonly Bereich[]): Set<string> {
  return new Set(
    verweise.flatMap((v) => {
      if (v.art === 'bereich') return [v.id]
      return v.art === 'epic' ? bereiche.filter(({ epic }) => epic === v.id).map(({ id }) => id) : []
    })
  )
}

function vorhabenStand(bestand: Bestand, vorhaben: Vorhaben): VorhabenStand {
  const { verweise } = vorhaben
  const prs = new Set(verweise.flatMap((v) => (v.art === 'pr' ? [v.id] : [])))
  const eigene = bereicheVon(verweise, bestand.bereiche)
  const alle = verweise.some(({ art }) => art === 'alle')
  const passt = ({ pr, bereiche }: { pr: number; bereiche: string[] }) => prs.has(pr) || eigene.has(bereiche[0] ?? '')
  return {
    vorhaben,
    merges: bestand.merges.filter(passt),
    offen: (bestand.offen ?? []).filter(passt),
    spalten: spaltenVon(bestand, (bereich) => alle || eigene.has(bereich))
  }
}

export const nachVorhaben = (bestand: Bestand): VorhabenStand[] =>
  bestand.roadmap.map((vorhaben) => vorhabenStand(bestand, vorhaben))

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
