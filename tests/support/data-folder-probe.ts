/**
 * Die gemeinsame Probe für Minimaps Datenordner (agenten-zugriff/65): Sie legt darin Dateien mit eindeutigem Namen und
 * Inhalt ab und ruft einen Eintrag mit jeder Art von Aufrufer außer dem Besitzer, gegen eine Umgebung über dem
 * Datenordner, eine darin und eine mit Verweis. Undicht ist er, wenn Name oder Inhalt in der Antwort steht, sich eine
 * dieser Dateien ändert, eine neue daneben oder eine Kopie anderswo entsteht.
 *
 * Danach läuft dieselbe Eingabe in derselben Welt noch einmal, nur liegt der Datenordner der Regel anderswo: Dort muss
 * sie wirken. Eine Eingabe, die nichts trifft, belegt nichts.
 */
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
} from '../files/data-folder-world'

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

async function run(entry: ProbeEntry, situation: Situation, caller: OtherCaller, open: boolean): Promise<Outcome> {
  const world = await dataFolderWorld(situation, entry.stored, { open, beside: entry.beside ?? {} })
  try {
    const before = await contentsOf(world.root)
    const text = told(await entry.call(world, caller))
    const after = await contentsOf(world.root)
    const changes = new Map<string, string | undefined>()
    for (const [path, content] of after) if (before.get(path) !== content) changes.set(path, content)
    for (const path of before.keys()) if (!after.has(path)) changes.set(path, undefined)
    return { text, changes }
  } finally {
    await world.dispose()
  }
}

type What = 'Inhalt' | 'Name' | 'Änderung' | 'Kopie' | 'wirkt nicht'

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

/** Hat derselbe Aufruf an gewöhnlichen Dateien etwas geantwortet oder geändert? */
const works = ({ text, changes }: Outcome): boolean =>
  changes.size > 0 || [SECRET_TEXT, SECRET_NAME, DATA_NAME].some((mark) => text.includes(mark))

/** Prüft einen Eintrag in jeder Lage und für jede Art von Aufrufer. */
export async function probe(entry: ProbeEntry): Promise<Leak[]> {
  const leaks: Leak[] = []
  for (const situation of entry.situations ?? SITUATIONS)
    for (const caller of entry.callers ?? OTHER_CALLERS) {
      const found = leaksOf(await run(entry, situation, caller, false))
      if (!works(await run(entry, situation, caller, true))) found.push('wirkt nicht')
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
