// Der Text des Kommandos als Markdown: lesbar im Terminal, im Chat und in einem Dokument.
import { type Befund, HORIZONTE } from './dokumente.ts'
import type { Gruppe, Merge, OffenerPr, VorhabenStand, Wartendes } from './stand.ts'

const zahl = (anzahl: number, einzahl: string, mehrzahl: string): string =>
  `${anzahl} ${anzahl === 1 ? einzahl : mehrzahl}`

const prZeile = ({ pr, titel, stufe, labels }: OffenerPr): string =>
  `- #${pr} ${titel} · ${stufe || 'ohne Stufe'}${labels.includes('blocked') ? ' · blockiert' : ''}`

const spaltenText = (spalten: Gruppe['spalten']): string =>
  spalten.map(({ titel, anzahl }) => `${titel} ${anzahl}`).join(' · ') || 'keine Tickets'

const absatz = (titel: string, zeilen: string[]): string[] => (zeilen.length ? ['', titel, '', ...zeilen] : [])

/** Woher die Zahlen stammen: ohne diese Zeile ist ein Stand wertlos. */
export interface Herkunft {
  ref: string
  commit: string
  tag: string
  github: boolean
}

export const herkunftZeile = ({ ref, commit, tag, github }: Herkunft): string =>
  `Stand: ${ref} ${commit} vom ${tag}${github ? ', offene Pull Requests von GitHub' : '. GitHub nicht erreichbar: offene Pull Requests fehlen'}.`

function vorhabenText({ vorhaben, merges, offen, spalten }: VorhabenStand): string[] {
  const { titel, warum, fertigWenn, entschieden } = vorhaben
  return [
    '',
    `### ${titel}${entschieden ? '' : ' (Vorschlag)'}`,
    '',
    warum,
    ...(fertigWenn ? ['', `Fertig, wenn: ${fertigWenn}`] : []),
    '',
    `${zahl(merges.length, 'Merge', 'Merges')} im Zeitraum · ${offen.length} offen · Tickets: ${spaltenText(spalten)}`,
    ...(offen.length ? ['', ...offen.map(prZeile)] : [])
  ]
}

export function roadmapText(staende: readonly VorhabenStand[]): string[] {
  if (!staende.length) return ['', 'Es gibt noch keine Roadmap (docs/ueberblick/roadmap.md).']
  return HORIZONTE.flatMap((horizont) => {
    const eigene = staende.filter(({ vorhaben }) => vorhaben.horizont === horizont)
    if (!eigene.length) return []
    if (horizont !== 'Nicht') return ['', `## ${horizont}`, ...eigene.flatMap(vorhabenText)]
    return ['', '## Nicht', '', ...eigene.map(({ vorhaben }) => `- ${vorhaben.titel}: ${vorhaben.warum}`)]
  })
}

export function epicText(gruppen: readonly Gruppe[], von: string): string[] {
  const zeilen = gruppen.map(
    ({ titel, merges, offen, spalten }) => `| ${titel} | ${merges.length} | ${offen.length} | ${spaltenText(spalten)} |`
  )
  return [
    '',
    '## Epics',
    '',
    `| Epic | Gemergt seit ${von} | Offen | Tickets |`,
    '| --- | --- | --- | --- |',
    ...zeilen
  ]
}

const mergeZeile = ({ pr, titel, tag, worum }: Merge): string =>
  `- **${titel}** (#${pr}, ${tag})${worum && `: ${worum}`}`

export function neuText(gruppen: readonly Gruppe[]): string[] {
  const zeilen = gruppen.flatMap(({ titel, merges }) =>
    absatz(`## ${titel} (${merges.length})`, merges.map(mergeZeile))
  )
  return zeilen.length ? zeilen : ['', 'Nichts gemergt.']
}

/** So viele Stapel nennt die Ausgabe einzeln; `--json` nennt alle. */
const STAPEL = 5

function abnahmeZeilen(abnahme: Wartendes['abnahme']): string[] {
  const summe = abnahme.reduce((bisher, { anzahl }) => bisher + anzahl, 0)
  const groesste = abnahme.slice(0, STAPEL).map(({ bereich, anzahl }) => `${bereich} ${anzahl}`)
  return summe
    ? [
        `${zahl(summe, 'Ticket', 'Tickets')} in ${zahl(abnahme.length, 'Bereich', 'Bereichen')}, am meisten: ${groesste.join(', ')}.`
      ]
    : []
}

export function wartetText(wartendes: Wartendes): string[] {
  const { vorschlaege, imReview, blockiert, rueckfragen, weitereRueckfragen, abnahme } = wartendes
  const zeilen = [
    ...absatz(
      '## Vorhaben ohne deine Entscheidung',
      vorschlaege.map(({ titel, horizont }) => `- ${titel} · ${horizont}`)
    ),
    ...absatz('## Im Review', imReview.map(prZeile)),
    ...absatz('## Gebaut, wartet auf Abnahme', abnahmeZeilen(abnahme)),
    ...absatz('## Blockiert', blockiert.map(prZeile)),
    ...absatz(
      '## Rückfragen zu „Jetzt“',
      rueckfragen.map(({ title, path }) => `- ${title} · ${path}`)
    ),
    ...(weitereRueckfragen
      ? ['', `Dazu ${zahl(weitereRueckfragen, 'Rückfrage', 'Rückfragen')} in anderen Bereichen.`]
      : [])
  ]
  return zeilen.length ? zeilen : ['', 'Nichts wartet auf dich.']
}

export function befundText(befunde: readonly Befund[]): string[] {
  if (!befunde.length) return ['Alle Dokumente sind gültig und aktuell.']
  return befunde.map(({ datei, art, text }) => `${art === 'fehler' ? 'Fehler' : 'Veraltet'} · ${datei} · ${text}`)
}
