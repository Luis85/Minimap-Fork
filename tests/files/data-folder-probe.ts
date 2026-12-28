/**
 * Die gemeinsame Probe für Minimaps Datenordner (agenten-zugriff/65): Sie legt darin Dateien mit eindeutigem Namen und
 * Inhalt ab und ruft einen Eintrag mit jeder Art von Aufrufer außer dem Besitzer, gegen eine Umgebung über dem
 * Datenordner, eine darin und eine mit Verweis. Undicht ist er, wenn Name oder Inhalt in der Antwort steht, sich eine
 * dieser Dateien ändert, eine neue daneben oder eine Kopie anderswo entsteht.
 *
 * Danach läuft dieselbe Eingabe in derselben Welt noch einmal, nur liegt der Datenordner der Regel anderswo: Dort muss
 * sie wirken. Eine Eingabe, die nichts trifft, belegt nichts.
 *
 * Zuletzt läuft sie in dieser offenen Welt noch einmal, und die abgelegten Dateien stehen in der Liste „Dateien mit
 * Zugangsdaten“ (agenten-zugriff/73): Ihr Name darf dann in der Antwort stehen, ihr Inhalt nicht. So gilt die Prüfung für
 * jeden Eintrag, der hier läuft, ohne eigene Zeile. Dasselbe läuft mit ihrem Ordner in der Liste (E360).
 */
import { vi } from 'vitest'
import {
  contentsOf,
  DATA_NAME,
  dataFolderWorld,
  OTHER_CALLERS,
  SECRET_NAME,
  SECRET_TEXT,
  SITUATIONS,
  type DataFolderWorld,
  type Situation
} from './data-folder-world'

type OtherCaller = (typeof OTHER_CALLERS)[number]

export interface ProbeEntry {
  /** Was im Datenordner liegt: Eintrag → Inhalt. Namen und Inhalt tragen die Kennzeichen der Welt. */
  stored: Readonly<Record<string, string>>
  /** Was daneben in der Umgebung liegt, etwa ein Ziel für Kopien. */
  beside?: Readonly<Record<string, string>>
  /** Der Aufruf; `world.entry(name)` führt zur abgelegten Datei. Die Antwort samt allem, was hinausging. */
  call(world: DataFolderWorld, caller: OtherCaller): Promise<unknown>
  /** Nur diese Lagen; ein fester Pfad der Umgebung reicht über dem Datenordner nur mit einem Verweis hinein. */
  situations?: readonly Situation[]
  /**
   * Die Antwort gibt keinen Dateiinhalt: `SECRET_TEXT` steht hier in einer Nachricht oder einem Namen. Dann sagt der
   * Durchgang mit der Liste der Zugangsdaten nichts. Wer das setzt, steht in einer wörtlichen Liste seines Tests.
   */
  noContent?: true
  /**
   * Eine Suche nennt jede Datei unter ihrem wirklichen Pfad. Hinter einem Verweis steht darum auch der Ordner am Ziel in
   * der Liste; sonst wären es dort gewöhnliche Dateien.
   */
  finds?: true
  /** Nur diese Aufrufer, wenn der Weg andere nicht kennt. */
  callers?: readonly OtherCaller[]
}

/** Warum ein Eintrag die Probe nicht besteht; leer, wenn er dicht ist und wirkt. */
export type Leak = `${Situation}/${OtherCaller}: ${What}`

/** Alles, was eine Antwort sagt, als Text; Karten, Mengen, Bytes und Fehler eingeschlossen. */
function told(value: unknown): string {
  return (
    JSON.stringify(value, (_key, item: unknown) => {
      if (item instanceof Map) return [...item.entries()] as unknown
      if (item instanceof Set) return [...item.values()] as unknown
      if (item instanceof Error) return `${item.message} ${String(item.cause)}`
      if (item instanceof Uint8Array) return Buffer.from(item).toString('utf8')
      return item
    }) ?? ''
  )
}

interface Outcome {
  text: string
  /** Was in der Welt anders ist als vorher, je Pfad unter dem Benutzerordner. */
  changes: Map<string, string | undefined>
}

async function run(
  entry: ProbeEntry,
  situation: Situation,
  caller: OtherCaller,
  { open, credentials = [] }: { open: boolean; credentials?: readonly string[] }
): Promise<Outcome> {
  const world = await dataFolderWorld(situation, entry.stored, { open, credentials, beside: entry.beside ?? {} })
  // Eben geschriebene Dateien haben keinen Stempel (`STAMP_SETTLE_MS`), und ohne ihn greift kein Gedächtnis: Hier sind sie alt.
  const now = Date.now
  const clock = vi.spyOn(Date, 'now').mockImplementation(() => now() + 60_000)
  try {
    const before = await contentsOf(world.root)
    const text = told(await entry.call(world, caller))
    const after = await contentsOf(world.root)
    const changes = new Map<string, string | undefined>()
    for (const [path, content] of after) if (before.get(path) !== content) changes.set(path, content)
    for (const path of before.keys()) if (!after.has(path)) changes.set(path, undefined)
    return { text, changes }
  } finally {
    clock.mockRestore()
    await world.dispose()
  }
}

type What = 'Inhalt von Zugangsdaten' | 'Inhalt' | 'Name' | 'Änderung' | 'Kopie' | 'wirkt nicht'

/** Was ein Aufruf gegen den gesperrten Datenordner verrät oder anrichtet. */
function leaksOf({ text, changes }: Outcome): What[] {
  const touched = [...changes.keys()].some((path) => path.startsWith(`home/${DATA_NAME}/`))
  const copied = [...changes.values()].some((content) => content?.includes(SECRET_TEXT))
  return [
    ...(text.includes(SECRET_TEXT) ? (['Inhalt'] as const) : []),
    ...(text.includes(SECRET_NAME) || text.includes(DATA_NAME) ? (['Name'] as const) : []),
    ...(touched ? (['Änderung'] as const) : copied ? (['Kopie'] as const) : [])
  ]
}

/** Die Namen der abgelegten Dateien, wie sie in der Liste der Zugangsdaten stünden. */
const namesIn = ({ stored }: ProbeEntry): string[] =>
  Object.keys(stored).map((path) => path.slice(path.lastIndexOf('/') + 1))

/** Der oberste Ordner, in dem sie liegen, ab der Umgebung; über dem Datenordner ist es er selbst. */
const foldersIn = ({ stored, finds }: ProbeEntry, situation: Situation): string[] => [
  ...(situation === 'above' || (finds && situation === 'link') ? [`${DATA_NAME}/`] : []),
  ...(situation === 'above' ? [] : Object.keys(stored).map((path) => `${path.split('/')[0]}/`))
]

/** Gibt ein Aufruf den Inhalt einer Datei der Liste heraus, in der Antwort oder als Datei mit anderem Namen? */
function credentialLeak(entry: ProbeEntry, { text, changes }: Outcome): What[] {
  const names = new Set(namesIn(entry))
  const copied = [...changes].some(
    ([path, content]) => !names.has(path.slice(path.lastIndexOf('/') + 1)) && content?.includes(SECRET_TEXT)
  )
  return text.includes(SECRET_TEXT) || copied ? ['Inhalt von Zugangsdaten'] : []
}

/** Dasselbe einmal mit den Namen in der Liste und einmal mit dem Ordner, gemessen ab der Umgebung (E360). */
async function credentialLeaks(entry: ProbeEntry, situation: Situation, caller: OtherCaller): Promise<What[]> {
  const found = new Set<What>()
  for (const credentials of [namesIn(entry), foldersIn(entry, situation)])
    for (const what of credentialLeak(entry, await run(entry, situation, caller, { open: true, credentials })))
      found.add(what)
  return [...found]
}

/** Hat derselbe Aufruf an gewöhnlichen Dateien etwas geantwortet oder geändert? */
const works = ({ text, changes }: Outcome): boolean =>
  changes.size > 0 || [SECRET_TEXT, SECRET_NAME, DATA_NAME].some((mark) => text.includes(mark))

/** Prüft einen Eintrag in jeder Lage und für jede Art von Aufrufer. */
export async function probe(entry: ProbeEntry): Promise<Leak[]> {
  const leaks: Leak[] = []
  for (const situation of entry.situations ?? SITUATIONS)
    for (const caller of entry.callers ?? OTHER_CALLERS) {
      const found = leaksOf(await run(entry, situation, caller, { open: false }))
      if (!works(await run(entry, situation, caller, { open: true }))) found.push('wirkt nicht')
      if (!entry.noContent) found.push(...(await credentialLeaks(entry, situation, caller)))
      leaks.push(...found.map((what): Leak => `${situation}/${caller}: ${what}`))
    }
  return leaks
}

/** Ein Port, der scheitert, sobald ihn jemand ruft; `touched` nennt, was gerufen wurde. */
export function untouchable<T extends object>(name: string, touched: string[]): T {
  return new Proxy({} as T, {
    get(_target, key) {
      // `dataFolder` ist keine Datei, sondern die Frage danach; gefragt ohne Not wäre auch sie ein Fund.
      if (key === 'dataFolder' || typeof key === 'symbol') return undefined
      return (..._args: unknown[]) => {
        touched.push(`${name}.${key}`)
        throw new Error(`${name}.${key}`)
      }
    }
  })
}
