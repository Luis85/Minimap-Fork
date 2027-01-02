// Epics als Verantwortungsbereiche: die Karten unter docs/ueberblick/epics/ und der Bericht eines Epics je Zielgruppe.
// Reine Auswertung; gelesen wird in lesen.ts, geschrieben wird der Text in epic-text.ts.
import { labelledField } from '../../src/shared/roadmap/parser.ts'
import { frontmatterField, normalize, scalar, splitMarkdown } from '../../src/shared/workflow/markdown.ts'
import { type Befund, ORDNER, type Vorhaben } from './dokumente.ts'
import {
  type Bestand,
  type Gruppe,
  type OffenerPr,
  type TicketStand,
  bereicheVon,
  nachEpic,
  rolleDes,
  spaltenVon
} from './stand.ts'

/** Für wen berichtet wird. Jede Zielgruppe bekommt andere Fakten aus demselben Bestand. */
export const ZIELGRUPPEN = ['auftraggeber', 'anwender', 'team', 'technik'] as const
export type Zielgruppe = (typeof ZIELGRUPPEN)[number]
export const istZielgruppe = (name: string): name is Zielgruppe => ZIELGRUPPEN.some((eine) => eine === name)

/** Wofür ein Epic da ist und wer es verantwortet; der Dateiname ist die ID des Epics. */
export interface Karte {
  datei: string
  epic: string
  /** Das Kürzel der Rolle, die es verantwortet, wie in der Teamdatei; kein Personenname. */
  owner: string
  nutzen: string
  fuerWen: string
  grenze: string
  gutWenn: string
}

export function leseKarte(datei: string, markdown: string): Karte {
  const { frontmatter, body } = splitMarkdown(normalize(markdown))
  const owner = frontmatterField(frontmatter, 'owner')
  return {
    datei,
    epic: datei.replace(/^.*\//, '').replace(/\.md$/, ''),
    owner: Array.isArray(owner) ? '' : scalar(owner),
    nutzen: labelledField(body, 'Nutzen'),
    fuerWen: labelledField(body, 'Für wen'),
    grenze: labelledField(body, 'Gehört nicht dazu'),
    gutWenn: labelledField(body, 'Gut, wenn')
  }
}

function kartenFehler(karte: Karte, epics: ReadonlySet<string>): string[] {
  const pflicht: [string, string][] = [
    ['`owner`', karte.owner],
    ['„Nutzen“', karte.nutzen],
    ['„Für wen“', karte.fuerWen],
    ['„Gehört nicht dazu“', karte.grenze],
    ['„Gut, wenn“', karte.gutWenn]
  ]
  return [
    ...(epics.has(karte.epic) ? [] : [`unbekanntes Epic ${karte.epic}`]),
    ...pflicht.flatMap(([name, wert]) => (wert ? [] : [`ohne ${name}`]))
  ]
}

/** Falsche Karten machen die Prüfung rot. */
export const kartenBefunde = (karten: readonly Karte[], epics: ReadonlySet<string>): Befund[] =>
  karten.flatMap((karte) =>
    kartenFehler(karte, epics).map((text) => ({ datei: karte.datei, art: 'fehler' as const, text }))
  )

/** Was noch niemand verantwortet. Nur ein Hinweis: Ein neues Feature oder Epic soll keinen Branch aufhalten. */
export function lueckenBefunde(karten: readonly Karte[], { config, bereiche }: Pick<Bestand, 'config' | 'bereiche'>) {
  const bekannt = new Set(config.epics.map(({ id }) => id))
  const mitKarte = new Set(karten.map(({ epic }) => epic))
  const luecke = (datei: string, text: string): Befund => ({ datei, art: 'veraltet', text })
  return [
    ...config.epics.flatMap(({ id }) =>
      mitKarte.has(id) ? [] : [luecke(`${ORDNER}/epics/${id}.md`, 'Karte des Epics fehlt')]
    ),
    ...bereiche.flatMap(({ id, epic }) =>
      bekannt.has(epic) ? [] : [luecke(`${config.root}/${id}/spec.md`, 'Feature ohne Epic')]
    )
  ]
}

export interface EpicBericht extends Gruppe {
  karte: Karte | undefined
  /** Die Vorhaben der Roadmap, die auf dieses Epic oder eines seiner Features zeigen. */
  vorhaben: Vorhaben[]
  features: { titel: string; spalten: Gruppe['spalten'] }[]
  blockiert: OffenerPr[]
  /** Bug-Tickets, die noch niemand behoben hat; gebaute zählen bei der Abnahme. */
  offeneBugs: TicketStand[]
}

/** Alles, woraus ein Bericht über das Epic `id` entsteht; `undefined`, wenn es das Epic nicht gibt. */
export function epicBericht(bestand: Bestand, karten: readonly Karte[], id: string): EpicBericht | undefined {
  const { config, bereiche, roadmap, tickets } = bestand
  const gruppe = config.epics.some((epic) => epic.id === id) && nachEpic(bestand).find((eine) => eine.id === id)
  if (!gruppe) return undefined
  const eigene = bereiche.filter(({ epic }) => epic === id)
  const ids = new Set(eigene.map((bereich) => bereich.id))
  const istOffen = (ticket: TicketStand) =>
    ids.has(ticket.feature) && !['fertig', 'abnahme'].includes(rolleDes(ticket, config))
  return {
    ...gruppe,
    karte: karten.find(({ epic }) => epic === id),
    vorhaben: roadmap.filter(({ verweise }) =>
      [...bereicheVon(verweise, bereiche)].some((bereich) => ids.has(bereich))
    ),
    features: eigene.map((bereich) => ({
      titel: bereich.title,
      spalten: spaltenVon(bestand, ({ feature }) => feature === bereich.id)
    })),
    blockiert: gruppe.offen.filter(({ labels }) => labels.includes('blocked')),
    offeneBugs: tickets.filter((ticket) => ticket.type === 'bug' && istOffen(ticket))
  }
}
