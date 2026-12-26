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
export type Rang = 'kritisch' | 'hoch' | 'mittel'
export interface Signal {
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

function signaleAus(fakten: Fakten, { ci, engpass }: Pick<Lage, 'ci' | 'engpass'>): Signal[] {
  const { jetzt, prs = [], nachtlauf = [], letzterMerge, kanaele = [], speicherFreiMb } = fakten
  const signale: Signal[] = []
  const melde = (rang: Rang, text: string): void => void signale.push({ rang, text })
  if (ci?.main?.ergebnis === 'rot') melde('kritisch', `main ist rot seit \`${ci.main.commit.slice(0, 10)}\``)
  for (const pr of prs.filter(({ stufe, rot }) => rot.length > 0 && /^in-/.test(stufe)))
    melde('hoch', `#${pr.nummer} ist rot: ${pr.rot.join(', ')}`)
  if (engpass && engpass.dahinter >= 3)
    melde(
      'hoch',
      `${engpass.dahinter} von ${engpass.offen} offenen Pull Requests kommen erst nach #${engpass.nummer} nach main`
    )
  for (const { bereich, name, fragen } of kanaele)
    if (fragen.length > 0) melde('hoch', `${bereich}/${name}: ${fragen.length} offene Frage(n) an den Nutzer`)
  for (const { bereich, name, inArbeit, geaendert } of kanaele) {
    const stunden = Math.floor(abstand(geaendert, jetzt) / STUNDE)
    if (inArbeit && stunden >= 2)
      melde('mittel', `${bereich}/${name}: seit ${stunden} Stunden kein neuer Stand zu ${inArbeit}`)
  }
  if (nachtlauf.length > 0)
    melde('mittel', `${nachtlauf.length} Meldungen des Nachtlaufs offen, die älteste vom ${aeltesteVon(nachtlauf)}`)
  const ruht = letzterMerge ? Math.floor(abstand(letzterMerge, jetzt) / TAG) : 0
  if (ruht >= 3) melde('mittel', `Seit ${ruht} Tagen kein Merge nach main`)
  const alt = prs.filter(({ geaendert }) => abstand(geaendert, jetzt) >= 14 * TAG).length
  if (alt > 0) melde('mittel', `${alt} Pull Requests ohne Änderung seit zwei Wochen`)
  if (speicherFreiMb !== undefined && speicherFreiMb < 1024)
    melde('mittel', `Nur ${speicherFreiMb} MB Speicher frei, keine schweren Läufe starten`)
  return signale.toSorted((a, b) => RANG.indexOf(a.rang) - RANG.indexOf(b.rang))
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
