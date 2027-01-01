/** Erfundene Checks dieses Entwurfs; Dauer in Sekunden. */
export type Zustand = 'laeuft' | 'bestanden' | 'durchgefallen' | 'nicht-gelaufen' | 'veraltet' | 'freigabe'

export const WORTE: Record<Zustand, string> = {
  laeuft: 'Läuft',
  bestanden: 'Bestanden',
  durchgefallen: 'Durchgefallen',
  'nicht-gelaufen': 'Nicht gelaufen',
  veraltet: 'Veraltet',
  freigabe: 'Wartet auf Freigabe'
}

export interface Check {
  name: string
  titel: string
  pflicht: boolean
  zustand: Zustand
  commit?: string
  dauer?: number
  ausgabe?: string
  teile?: Check[]
}

export const AKTUELL = '7c1e9a2'

export const checks = (): Check[] => [
  {
    ...{ name: 'vor-dem-merge', titel: 'Vor dem Merge', pflicht: true, zustand: 'durchgefallen' },
    ...{ commit: AKTUELL, dauer: 81 },
    teile: [
      { name: 'format', titel: 'Format', pflicht: false, zustand: 'bestanden', dauer: 6 },
      {
        ...{ name: 'lint', titel: 'Lint', pflicht: false, zustand: 'durchgefallen', dauer: 75 },
        ausgabe:
          'src/main/checks/index.ts\n  42:7  error  „found“ wird nie benutzt\n\n✖ 1 Problem (1 Fehler, 0 Warnungen)\nExit-Code 1'
      },
      { name: 'tests', titel: 'Tests', pflicht: false, zustand: 'nicht-gelaufen' }
    ]
  },
  { name: 'migration', titel: 'Datenbank-Migration', pflicht: true, zustand: 'freigabe' },
  {
    ...{ name: 'links', titel: 'Links in der Doku', pflicht: false, zustand: 'veraltet', commit: '41d0b6f', dauer: 12 },
    ausgabe: '318 Links geprüft, alle erreichbar\nExit-Code 0'
  },
  { name: 'bundle', titel: 'Bundle-Größe', pflicht: false, zustand: 'laeuft', commit: AKTUELL, dauer: 23 }
]

export const PLATTFORM = [
  { name: 'CI grün', wort: 'Bestanden' },
  { name: 'E2E (Linux)', wort: 'Läuft' }
]

export interface Zeile {
  text: string
  art?: 'neu' | 'weg'
}
export const AENDERUNGEN: { datei: string; zeilen: Zeile[] }[] = [
  {
    datei: '.minimap/checks/migration.yaml',
    zeilen: [
      { text: 'title: Datenbank-Migration' },
      { text: 'run: scripts/migration.mjs' },
      { text: 'timeout: 2m', art: 'weg' },
      { text: 'timeout: 10m', art: 'neu' }
    ]
  },
  {
    datei: 'scripts/migration.mjs',
    zeilen: [
      { text: "import { execFileSync } from 'node:child_process'" },
      { text: "execFileSync('npm', ['run', 'migrate:check'])", art: 'weg' },
      { text: "execFileSync('npm', ['run', 'migrate:up'])", art: 'neu' },
      { text: "execFileSync('npm', ['run', 'migrate:down'])", art: 'neu' }
    ]
  }
]

export interface Messreihe {
  name: string
  titel: string
  laeufe: { commit: string; dauer: number; ergebnis: 'bestanden' | 'durchgefallen' | 'zeit' }[]
  langsamerSeit?: string
  anteile?: { titel: string; dauer: number }[]
}

const reihe = (dauern: number[], rot: number[], zeit: number[] = []): Messreihe['laeufe'] =>
  dauern.map((dauer, index) => ({
    commit: (0x4a10f3 + index * 7919).toString(16),
    dauer,
    ergebnis: zeit.includes(index) ? 'zeit' : rot.includes(index) ? 'durchgefallen' : 'bestanden'
  }))

const lint = reihe([48, 51, 47, 50, 49, 52, 48, 50, 74, 76, 73, 78, 75, 77, 74, 75], [3, 15])
const tests = reihe([190, 188, 195, 201, 192, 187, 600, 199, 194, 203, 198, 196, 205, 197, 201, 199], [5, 9], [6])
const format = reihe([6, 6, 7, 6, 5, 6, 6, 7, 6, 6, 6, 7, 6, 6, 5, 6], [])

export const MESSREIHEN: Messreihe[] = [
  {
    ...{ name: 'vor-dem-merge', titel: 'Vor dem Merge' },
    laeufe: reihe([244, 245, 249, 57, 246, 245, 653, 256, 274, 285, 277, 281, 286, 280, 280, 81], [3, 5, 9, 15], [6]),
    ...{ langsamerSeit: lint[8]!.commit },
    anteile: [
      { titel: 'Format', dauer: 6 },
      { titel: 'Lint', dauer: 75 },
      { titel: 'Tests', dauer: 199 }
    ]
  },
  { name: 'tests', titel: 'Tests', laeufe: tests },
  { name: 'lint', titel: 'Lint', laeufe: lint, langsamerSeit: lint[8]!.commit },
  { name: 'format', titel: 'Format', laeufe: format }
]

export function dauerWort(sekunden: number): string {
  const minuten = Math.floor(sekunden / 60)
  return minuten ? `${minuten} min ${sekunden % 60} s` : `${sekunden} s`
}

/** Typisch und längste zählen nur bestandene Läufe: Ein durchgefallener endet oft früh. Zeitüberschreitungen stehen getrennt. */
export function werte(laeufe: Messreihe['laeufe']) {
  const gezaehlt = laeufe.filter(({ ergebnis }) => ergebnis !== 'zeit')
  const dauern = gezaehlt.filter(({ ergebnis }) => ergebnis === 'bestanden').map(({ dauer }) => dauer).toSorted((a, b) => a - b)
  const mitte = Math.floor(dauern.length / 2)
  const typisch = dauern.length % 2 ? dauern[mitte]! : Math.round((dauern[mitte - 1]! + dauern[mitte]!) / 2)
  return {
    ...{ letzte: gezaehlt.at(-1)!.dauer, typisch, laengste: dauern.at(-1)!, zahl: gezaehlt.length },
    durchgefallen: gezaehlt.filter(({ ergebnis }) => ergebnis === 'durchgefallen').length,
    zeit: laeufe.length - gezaehlt.length
  }
}
