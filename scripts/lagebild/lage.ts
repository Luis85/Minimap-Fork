/**
 * Das Lagebild für das Produktmanagement: aus gelesenen Fakten werden Kennzahlen und Auffälligkeiten. Reine Regeln, ohne
 * Git, GitHub und Uhr; was fehlt, steht als Lücke da und nie als Null.
 */
export interface Pr {
  nummer: number
  titel: string
  zweig: string
  basis: string
  stufe: string
  rot: string[]
  geaendert: string
}
export interface Lauf {
  zweig: string
  ereignis: string
  /** `offen`: läuft noch. `sonst`: abgebrochen oder übersprungen, zählt weder als grün noch als rot. */
  ergebnis: 'gruen' | 'rot' | 'offen' | 'sonst'
  commit: string
  beginn: string
  ende: string
}
export interface Meldung {
  nummer: number
  titel: string
  seit: string
}
export interface Kanal {
  bereich: string
  name: string
  geaendert: string
  inArbeit: string
  fragen: string[]
  reihenfolge: string[]
}
/** Eine Quelle, die nicht antwortete, ist `undefined`. */
export interface Fakten {
  jetzt: string
  prs?: Pr[]
  laeufe?: Lauf[]
  nachtlauf?: Meldung[]
  letzterMerge?: string
  kanaele?: Kanal[]
  ueberblick?: string
  speicherFreiMb?: number
}
type Rang = 'kritisch' | 'hoch' | 'mittel'
interface Signal {
  rang: Rang
  text: string
}
export interface Lage {
  fakten: Fakten
  luecken: string[]
  ci?: { gruen: number; rot: number; offen: number; minuten?: number; main?: Lauf }
  stufen?: [string, number][]
  engpass?: { nummer: number; titel: string; dahinter: number; offen: number }
  signale: Signal[]
}

const STUNDE = 3_600_000
const TAG = 24 * STUNDE
const RANG: readonly Rang[] = ['kritisch', 'hoch', 'mittel']
const NAMEN = {
  prs: 'Pull Requests',
  laeufe: 'CI-Läufe',
  nachtlauf: 'Meldungen des Nachtlaufs',
  letzterMerge: 'letzter Merge',
  kanaele: 'Kanäle der Sessions',
  ueberblick: 'Überblick der Tickets',
  speicherFreiMb: 'freier Speicher'
} as const

const abstand = (von: string, bis: string): number => Date.parse(bis) - Date.parse(von)

function median(werte: readonly number[]): number | undefined {
  const sortiert = werte.toSorted((a, b) => a - b)
  return sortiert[Math.floor((sortiert.length - 1) / 2)]
}

function ciAus(laeufe: readonly Lauf[]): NonNullable<Lage['ci']> {
  const zahl = (ergebnis: Lauf['ergebnis']): number => laeufe.filter((lauf) => lauf.ergebnis === ergebnis).length
  const dauer = median(
    laeufe
      .filter(({ ereignis, ergebnis }) => ereignis === 'pull_request' && ergebnis === 'gruen')
      .map(({ beginn, ende }) => abstand(beginn, ende))
  )
  const main = laeufe
    .filter(({ zweig, ergebnis }) => zweig === 'main' && (ergebnis === 'gruen' || ergebnis === 'rot'))
    .toSorted((a, b) => b.beginn.localeCompare(a.beginn))[0]
  return {
    gruen: zahl('gruen'),
    rot: zahl('rot'),
    offen: zahl('offen'),
    ...(dauer !== undefined && { minuten: Math.round(dauer / 60_000) }),
    ...(main && { main })
  }
}

/** Die Pull Requests, über die ein Pull Request nach `main` kommt; ein Kreis endet, statt sich zu drehen. */
export function wegNachMain(pr: Pr, prs: readonly Pr[]): Pr[] {
  const weg: Pr[] = []
  let basis = pr.basis
  for (;;) {
    const naechster = prs.find(({ zweig }) => zweig === basis)
    if (!naechster || naechster === pr || weg.includes(naechster)) return weg
    weg.push(naechster)
    basis = naechster.basis
  }
}

/** Der Pull Request, auf den die meisten anderen warten. Bei Gleichstand der, der näher an `main` liegt. */
function engpassAus(prs: readonly Pr[]): Lage['engpass'] {
  const wege = prs.map((pr) => wegNachMain(pr, prs))
  const beste = prs
    .map((pr) => ({ pr, dahinter: wege.filter((weg) => weg.includes(pr)).length, tiefe: wegNachMain(pr, prs).length }))
    .toSorted((a, b) => b.dahinter - a.dahinter || a.tiefe - b.tiefe)[0]
  if (!beste?.dahinter) return undefined
  return { nummer: beste.pr.nummer, titel: beste.pr.titel, dahinter: beste.dahinter, offen: prs.length }
}

function stufenAus(prs: readonly Pr[]): [string, number][] {
  const zahlen = new Map<string, number>()
  for (const { stufe } of prs) zahlen.set(stufe, (zahlen.get(stufe) ?? 0) + 1)
  return [...zahlen].toSorted((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
}

const wenn = (gilt: boolean, rang: Rang, text: () => string): Signal[] => (gilt ? [{ rang, text: text() }] : [])

function signaleDerPrs({ prs = [] }: Fakten, engpass: Lage['engpass']): Signal[] {
  return [
    ...prs
      .filter(({ stufe, rot }) => rot.length > 0 && /^in-/.test(stufe))
      .map(({ nummer, rot }): Signal => ({ rang: 'hoch', text: `#${nummer} ist rot: ${rot.join(', ')}` })),
    ...(engpass && engpass.dahinter >= 3
      ? wenn(
          true,
          'hoch',
          () =>
            `${engpass.dahinter} von ${engpass.offen} offenen Pull Requests kommen erst nach #${engpass.nummer} nach main`
        )
      : [])
  ]
}

const signaleDerKanaele = ({ jetzt, kanaele = [] }: Fakten): Signal[] =>
  kanaele.flatMap(({ bereich, name, fragen, inArbeit, geaendert }) => {
    const stunden = Math.floor(abstand(geaendert, jetzt) / STUNDE)
    return [
      ...wenn(fragen.length > 0, 'hoch', () => `${bereich}/${name}: ${fragen.length} offene Frage(n) an den Nutzer`),
      ...wenn(
        inArbeit !== '' && stunden >= 2,
        'mittel',
        () => `${bereich}/${name}: seit ${stunden} Stunden kein neuer Stand zu ${inArbeit}`
      )
    ]
  })

function signaleDesBetriebs({ jetzt, prs = [], nachtlauf = [], letzterMerge, speicherFreiMb }: Fakten): Signal[] {
  const alt = prs.filter(({ geaendert }) => abstand(geaendert, jetzt) >= 14 * TAG).length
  const ruht = letzterMerge ? Math.floor(abstand(letzterMerge, jetzt) / TAG) : 0
  return [
    ...wenn(
      nachtlauf.length > 0,
      'mittel',
      () => `${nachtlauf.length} Meldungen des Nachtlaufs offen, die älteste vom ${aeltesteVon(nachtlauf)}`
    ),
    ...wenn(ruht >= 3, 'mittel', () => `Seit ${ruht} Tagen kein Merge nach main`),
    ...wenn(alt > 0, 'mittel', () => `${alt} Pull Requests ohne Änderung seit zwei Wochen`),
    ...wenn(
      speicherFreiMb !== undefined && speicherFreiMb < 1024,
      'mittel',
      () => `Nur ${speicherFreiMb} MB Speicher frei, keine schweren Läufe starten`
    )
  ]
}

function signaleAus(fakten: Fakten, { ci, engpass }: Pick<Lage, 'ci' | 'engpass'>): Signal[] {
  const main = ci?.main
  return [
    ...(main?.ergebnis === 'rot'
      ? wenn(true, 'kritisch', () => `main ist rot seit \`${main.commit.slice(0, 10)}\``)
      : []),
    ...signaleDerPrs(fakten, engpass),
    ...signaleDerKanaele(fakten),
    ...signaleDesBetriebs(fakten)
  ].toSorted((a, b) => RANG.indexOf(a.rang) - RANG.indexOf(b.rang))
}

const aeltesteVon = (meldungen: readonly Meldung[]): string =>
  meldungen.map(({ seit }) => seit.slice(0, 10)).toSorted((a, b) => a.localeCompare(b))[0] ?? ''

export function lageAus(fakten: Fakten): Lage {
  const ci = fakten.laeufe && ciAus(fakten.laeufe)
  const engpass = fakten.prs && engpassAus(fakten.prs)
  return {
    fakten,
    luecken: Object.entries(NAMEN).flatMap(([feld, name]) =>
      fakten[feld as keyof typeof NAMEN] === undefined ? [name] : []
    ),
    ...(ci && { ci }),
    ...(fakten.prs && { stufen: stufenAus(fakten.prs) }),
    ...(engpass && { engpass }),
    signale: signaleAus(fakten, { ...(ci && { ci }), ...(engpass && { engpass }) })
  }
}
