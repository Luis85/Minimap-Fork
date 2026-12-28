// Der Text zu `npm run ueberblick -- epic`: die Liste der Epics und der Bericht eines Epics je Zielgruppe.
import { absatz, mergeZeile, prZeile, spaltenText } from './ausgabe.ts'
import type { EpicBericht, Karte, Zielgruppe } from './epics.ts'
import type { Gruppe, Rolle } from './stand.ts'

const NIEMAND = 'niemand'

/** Je Epic eine Zeile: wer es verantwortet und wie viel darin liegt. */
export function epicListe(gruppen: readonly Gruppe[], karten: readonly Karte[]): string[] {
  const owner = new Map(karten.map((karte) => [karte.epic, karte.owner]))
  return [
    '# Epics und ihre Verantwortlichen',
    '',
    '| Epic | ID | Verantwortlich | Tickets |',
    '| --- | --- | --- | --- |',
    ...gruppen
      .filter(({ id, spalten }) => id || spalten.length)
      .map(
        ({ id, titel, spalten }) =>
          `| ${titel} | ${id && `\`${id}\``} | ${owner.get(id) || NIEMAND} | ${spaltenText(spalten)} |`
      )
  ]
}

const anzahl = (spalten: Gruppe['spalten'], ...rollen: Rolle[]): number =>
  spalten.filter(({ rolle }) => rollen.includes(rolle)).reduce((summe, spalte) => summe + spalte.anzahl, 0)

const oder = (zeilen: string[], leer: string): string[] => (zeilen.length ? zeilen : [leer])

/** Features mit Tickets in diesen Spalten, das größte zuerst. */
function jeFeature({ features }: EpicBericht, ...rollen: Rolle[]): string[] {
  return features
    .map(({ titel, spalten }) => ({ titel, n: anzahl(spalten, ...rollen) }))
    .filter(({ n }) => n)
    .sort((a, b) => b.n - a.n)
    .map(({ titel, n }) => `- ${titel}: ${n}`)
}

function fuerAuftraggeber(bericht: EpicBericht, von: string): string[] {
  const { vorhaben, merges, offen, blockiert, spalten } = bericht
  return [
    ...absatz(
      '## In der Roadmap',
      oder(
        vorhaben.map(({ titel, horizont, fertigWenn }) => `- ${horizont}: ${titel}${fertigWenn && ` · ${fertigWenn}`}`),
        '- Kein Vorhaben nennt dieses Epic.'
      )
    ),
    ...absatz('## Fortschritt', [`- Seit ${von} gemergt: ${merges.length}, offen: ${offen.length}`]),
    ...absatz('## Wartet auf eine Entscheidung', [
      `- Gebaut, nicht abgenommen: ${anzahl(spalten, 'abnahme')}`,
      `- Mit Rückfrage: ${anzahl(spalten, 'klaeren')}`
    ]),
    ...absatz('## Blockiert', blockiert.map(prZeile))
  ]
}

function fuerAnwender({ merges }: EpicBericht, von: string): string[] {
  // „nur Doku“ meint die App; hier zählen auch Skills und Abläufe, darum fällt der Zusatz weg.
  const spuerbar = merges.filter(({ nurNotizen }) => !nurNotizen).map((merge) => ({ ...merge, nurDoku: false }))
  return [
    ...absatz(`## Gemergt seit ${von}`, oder(spuerbar.map(mergeZeile), '- Nichts, was sich am Produkt ändert.')),
    '',
    'Gemergt heißt noch nicht ausgeliefert: Beim Anwender ist es erst mit einem Release.'
  ]
}

function fuerTeam(bericht: EpicBericht): string[] {
  return [
    ...absatz('## Bereit zum Bauen', oder(jeFeature(bericht, 'bereit'), '- Nichts.')),
    ...absatz('## Im Bau', jeFeature(bericht, 'bau')),
    ...absatz('## Zu klären oder einzuordnen', jeFeature(bericht, 'klaeren', 'einordnen')),
    ...absatz('## Offene Pull Requests', bericht.offen.map(prZeile))
  ]
}

function fuerTechnik(bericht: EpicBericht): string[] {
  const { offeneBugs, merges } = bericht
  return [
    ...absatz(
      '## Offene Bugs',
      oder(
        offeneBugs.map(({ title, path }) => `- ${title} · ${path}`),
        '- Keine als Bug geführten Tickets.'
      )
    ),
    ...absatz('## Gebaut, nicht abgenommen', jeFeature(bericht, 'abnahme')),
    ...absatz('## Merges mit Code', merges.filter(({ nurDoku }) => !nurDoku).map(mergeZeile))
  ]
}

const TEXTE: Record<Zielgruppe, (bericht: EpicBericht, von: string) => string[]> = {
  auftraggeber: fuerAuftraggeber,
  anwender: fuerAnwender,
  team: fuerTeam,
  technik: fuerTechnik
}

/** Die Fakten eines Epics für eine Zielgruppe. Die Sätze dazwischen schreibt der Owner (Skill `own-epic`). */
export function epicBerichtText(bericht: EpicBericht, zielgruppe: Zielgruppe, von: string): string[] {
  const { titel, karte } = bericht
  return [
    `# ${titel}: Bericht für ${zielgruppe}`,
    '',
    ...(karte
      ? [karte.nutzen, '', `Verantwortlich: ${karte.owner || NIEMAND} · Gut, wenn: ${karte.gutWenn}`]
      : ['Dieses Epic hat noch keine Karte.']),
    ...TEXTE[zielgruppe](bericht, von)
  ]
}
