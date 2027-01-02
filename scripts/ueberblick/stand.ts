// Der Stand des Projekts aus Epics, Bereichen, Tickets, Merges und offenen Pull Requests. Reine Auswertung, damit
// derselbe Bestand immer dasselbe ergibt; gelesen wird in lesen.ts, geschrieben wird der Text in ausgabe.ts.
// Tickets zählt `src/shared/roadmap/progress.ts`, derselbe Code wie in der App; hier bekommen die Zahlen ihre deutschen
// Namen für `--json`, und die Pull Requests kommen dazu.
import {
  type Area,
  type ColumnCount,
  type ColumnRole,
  type CountedTicket,
  type Progress,
  type ReleasePlan,
  areasOf,
  belongsTo,
  countColumns,
  roleOf,
  undertakingProgress
} from '../../src/shared/roadmap/progress.ts'
import { columnOf, reviewColumn } from '../../src/shared/workflow/board.ts'
import type { Feature, Ticket, WorkflowConfig } from '../../src/shared/workflow/model.ts'
import { type Verweis, type Vorhaben, alsReference } from './dokumente.ts'

export type Bereich = Pick<Feature, 'title'> & Area
export type TicketStand = Pick<Ticket, 'title'> & CountedTicket

export interface Merge {
  pr: number
  titel: string
  tag: string
  /** Die Bereiche, deren Dateien der Merge geändert hat, der mit den meisten zuerst. */
  bereiche: string[]
  /** Ob er nur Dokumente, Tickets, Datensätze oder Skills ändert. */
  nurDoku: boolean
  /** Ob er nur Dokumente, Tickets und Datensätze ändert, also nichts, was jemand benutzt, auch keine Skills. */
  nurNotizen: boolean
  /** Der erste Absatz aus „Worum es geht“, leer ohne Beschreibung. */
  worum: string
  /** Die Zeile „Vorhaben“ der Beschreibung, leer ohne Angabe. */
  vorhaben: string
}

export interface OffenerPr {
  pr: number
  titel: string
  stufe: string
  entwurf: boolean
  labels: string[]
  bereiche: string[]
  /** Wie bei `Merge`. */
  vorhaben: string
}

export interface Bestand {
  config: WorkflowConfig
  bereiche: Bereich[]
  tickets: TicketStand[]
  merges: Merge[]
  /** `undefined`: GitHub hat nicht geantwortet. */
  offen: OffenerPr[] | undefined
  roadmap: Vorhaben[]
  /** Die Plandatei je Version, die ein Vorhaben nennt. */
  plaene?: ReadonlyMap<string, ReleasePlan>
}

/** Was eine Spalte des Boards bedeutet, unabhängig von ihrem Titel. `''`: keine der bekannten. */
export type Rolle = 'einordnen' | 'klaeren' | 'bereit' | 'bau' | 'abnahme' | 'fertig' | ''

const ROLLEN: Record<ColumnRole, Rolle> = {
  triage: 'einordnen',
  clarify: 'klaeren',
  ready: 'bereit',
  build: 'bau',
  review: 'abnahme',
  done: 'fertig',
  other: ''
}

/** Was die Spalte eines Tickets bedeutet. */
export const rolleDes = (ticket: TicketStand, config: WorkflowConfig): Rolle => ROLLEN[roleOf(ticket, config)]

interface Ausschnitt {
  merges: Merge[]
  offen: OffenerPr[]
  /** Tickets je Spalte, in der Reihenfolge des Boards, ohne leere Spalten. */
  spalten: { titel: string; rolle: Rolle; anzahl: number }[]
}

export interface Gruppe extends Ausschnitt {
  /** Die ID des Epics, leer für die Bereiche ohne Epic. */
  id: string
  titel: string
}

export interface VorhabenStand extends Ausschnitt {
  vorhaben: Vorhaben
  /** Merges in seinen Bereichen, die kein Vorhaben nennen: Ohne sie sähe Arbeit wie Stillstand aus. */
  ohneAngabe: number
  /** Nur, wenn es ein Release nennt: Dann zählen dessen Tickets, nicht die seiner Bereiche. */
  umfang?: Umfang
}

/** Der Umfang des Release eines Vorhabens. `ungueltig`: Ein Teil der Plandatei zählt nicht. */
export type Umfang =
  | { erledigt: number; gesamt: number; verworfen: number; fehlen: number; ungueltig: boolean }
  | { ausgeliefert: number; ungueltig: boolean }
  | { grund: 'ungueltige-version' | 'fehlt' | 'unlesbar' | 'abgesagt' }

const alsSpalten = (counts: readonly ColumnCount[]): Ausschnitt['spalten'] =>
  counts.map(({ title, role, count }) => ({ titel: title, rolle: ROLLEN[role], anzahl: count }))

export const spaltenVon = (
  { config, tickets }: Bestand,
  gehoertDazu: (ticket: TicketStand) => boolean
): Ausschnitt['spalten'] => alsSpalten(countColumns(tickets.filter(gehoertDazu), config))

/**
 * Je Epic ein Ausschnitt, in der Reihenfolge des Feature Backlogs, danach die Bereiche ohne Epic. Ein Pull Request zählt
 * nur in seinem ersten Bereich, dem mit den meisten geänderten Dateien: Sonst zählte ein Aufräumen quer durch alle
 * Bereiche überall mit.
 */
export function nachEpic(bestand: Bestand): Gruppe[] {
  const epics = [...bestand.config.epics, { id: '', title: 'Ohne Epic' }]
  const bekannt = new Set(epics.map(({ id }) => id))
  const epicVon = new Map(bestand.bereiche.map(({ id, epic }) => [id, bekannt.has(epic) ? epic : '']))
  const heimat = ({ bereiche }: { bereiche: string[] }): string => epicVon.get(bereiche[0] ?? '') ?? ''
  return epics.map(({ id, title }) => ({
    id,
    titel: title,
    merges: bestand.merges.filter((merge) => heimat(merge) === id),
    offen: (bestand.offen ?? []).filter((pr) => heimat(pr) === id),
    spalten: spaltenVon(bestand, ({ feature }) => (epicVon.get(feature) ?? '') === id)
  }))
}

/** Die Bereiche hinter den Verweisen eines Vorhabens; ein Epic steht für alle seine Bereiche. */
export const bereicheVon = (verweise: readonly Verweis[], bereiche: readonly Bereich[]): Set<string> =>
  areasOf(verweise.map(alsReference), bereiche)

/** Ob ein Ticket zu den Verweisen gehört. */
const ticketsVon = (verweise: readonly Verweis[], bereiche: readonly Bereich[]): ((ticket: TicketStand) => boolean) =>
  belongsTo(verweise.map(alsReference), bereiche)

const GRUENDE = {
  'invalid-version': 'ungueltige-version',
  missing: 'fehlt',
  unreadable: 'unlesbar',
  cancelled: 'abgesagt'
} as const

function umfangAus(progress: Progress): { umfang?: Umfang } {
  switch (progress.basis) {
    case 'release': {
      const { done, total, discarded, missing, partly } = progress
      return { umfang: { erledigt: done, gesamt: total, verworfen: discarded, fehlen: missing, ungueltig: partly } }
    }
    case 'shipped':
      return { umfang: { ausgeliefert: progress.shipped, ungueltig: progress.partly } }
    case 'release-unavailable':
      return { umfang: { grund: GRUENDE[progress.reason] } }
    default:
      return {}
  }
}

/** Die Tickets eines Vorhabens, gezählt wie in der App. */
function gezaehlt({ release = '', verweise }: Vorhaben, { config, bereiche, tickets, plaene }: Bestand) {
  const board = { config, areas: bereiche, tickets }
  const progress = undertakingProgress({ release, references: verweise.map(alsReference) }, board, plaene?.get(release))
  return { spalten: alsSpalten('columns' in progress ? progress.columns : []), ...umfangAus(progress) }
}

type Zugeordnet = Pick<Merge, 'pr' | 'vorhaben'>

/**
 * Das Vorhaben eines Pull Requests: das seiner Zeile „Vorhaben“, sonst das erste, das ihn in der Roadmap nennt. Aus
 * seinen Dateien wird es nicht geraten; `undefined` heißt neben der Roadmap.
 */
function vorhabenVon({ pr, vorhaben }: Zugeordnet, roadmap: readonly Vorhaben[]): Vorhaben | undefined {
  if (vorhaben) return roadmap.find(({ titel }) => titel.toLowerCase() === vorhaben.toLowerCase())
  return roadmap.find(({ verweise }) => verweise.some((v) => v.art === 'pr' && v.id === pr))
}

export function nachVorhaben(bestand: Bestand): VorhabenStand[] {
  const { roadmap, merges, offen = [], bereiche } = bestand
  const lose = merges.filter((pr) => !pr.vorhaben && !vorhabenVon(pr, roadmap))
  const inBereichen = ({ verweise }: Vorhaben) => {
    const eigene = bereicheVon(verweise, bereiche)
    return lose.filter((pr) => eigene.has(pr.bereiche[0] ?? '')).length
  }
  return roadmap.map((vorhaben) => ({
    vorhaben,
    ohneAngabe: inBereichen(vorhaben),
    merges: merges.filter((pr) => vorhabenVon(pr, roadmap) === vorhaben),
    offen: offen.filter((pr) => vorhabenVon(pr, roadmap) === vorhaben),
    ...gezaehlt(vorhaben, bestand)
  }))
}

/** Pull Requests ohne Vorhaben. `ohneAngabe`: wie viele davon keine Zeile „Vorhaben“ haben. */
export interface Daneben {
  merges: Merge[]
  offen: OffenerPr[]
  ohneAngabe: number
}

export function nebenDerRoadmap({ roadmap, merges, offen = [] }: Bestand): Daneben {
  const daneben = {
    merges: merges.filter((pr) => !vorhabenVon(pr, roadmap)),
    offen: offen.filter((pr) => !vorhabenVon(pr, roadmap))
  }
  const ohneAngabe = [...daneben.merges, ...daneben.offen].filter(({ vorhaben }) => !vorhaben).length
  return { ...daneben, ohneAngabe }
}

export interface Wartendes {
  vorschlaege: Vorhaben[]
  imReview: OffenerPr[]
  blockiert: OffenerPr[]
  /** Rückfragen in den Bereichen, an denen gerade gearbeitet wird (Horizont „Jetzt“). */
  rueckfragen: TicketStand[]
  /** Alle übrigen Rückfragen, nur als Zahl. */
  weitereRueckfragen: number
  /** Tickets, die noch niemand eingeordnet hat. */
  einordnen: number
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
  // Ein Vorhaben mit `alle` zählt hier nicht: Sonst stünde jede Rückfrage unter „Jetzt“.
  const jetzt = roadmap
    .filter(({ horizont, verweise }) => horizont === 'Jetzt' && !verweise.some(({ art }) => art === 'alle'))
    .map(({ verweise }) => ticketsVon(verweise, bereiche))
  const fragen = tickets.filter(({ status }) => status === 'needs-info')
  const rueckfragen = fragen.filter((ticket) => jetzt.some((passt) => passt(ticket)))
  const blockiert = offen.filter(({ labels }) => labels.includes('blocked'))
  return {
    vorschlaege: roadmap.filter(({ entschieden }) => !entschieden),
    imReview: offen.filter((pr) => pr.stufe === 'in-review' && !blockiert.includes(pr)),
    blockiert,
    rueckfragen,
    weitereRueckfragen: fragen.length - rueckfragen.length,
    einordnen: spaltenVon(bestand, () => true).find(({ rolle }) => rolle === 'einordnen')?.anzahl ?? 0,
    abnahme: stapel(bestand)
  }
}
