/**
 * Der Verlauf des Vorhabens: Jeder Commit einer Laufdatei ist ein Schnappschuss, und zu jedem Zeitpunkt, an dem sich etwas
 * änderte, gilt je Datei ihr letzter lesbarer Stand bis dahin. Hier steht nur die Rechnung; aus Git liest
 * `verlauf-git.ts`.
 */
import { basename } from 'node:path'
import { readDepartment } from './dateien.ts'
import { parseJson } from './json.ts'
import { type Department, type Entry, readLenient, type Run, runSchema } from './schema.ts'

/** Wo eine Laufdatei liegt: der Branch und der Pfad vom Projekt aus. */
interface Place {
  ref: string
  file: string
}

/** Eine Laufdatei, wie ein Commit sie hinterließ. */
export interface Snapshot {
  /** Commit-Zeit in Millisekunden, nie vor der des Vorgängers. */
  at: number
  /** Der Commit wurde deutlich später geschrieben als sein Inhalt, etwa bei einem Rebase; seine Zeit sagt dann wenig. */
  rewritten: boolean
  /** `undefined`: Der Commit hat die Datei gelöscht oder umbenannt. */
  text: string | undefined
}

export interface HistoryReader {
  isShallow(): boolean
  /** Je Ort die Schnappschüsse, die ältesten zuerst; `undefined`, wenn Git den Branch nicht kennt. */
  read(places: readonly Place[]): (readonly Snapshot[] | undefined)[]
}

/** Der Stand aller Laufdateien zu einem Zeitpunkt. */
export interface Moment {
  at: number
  run: Run
  departments: readonly Department[]
  /**
   * `lauf.json` nennt hier zum ersten Mal eine Datei, die es schon länger gab. Was dabei auf einmal zu sehen ist, war
   * womöglich lange vorher so.
   */
  late?: boolean
}

/** Was am Verlauf fehlt oder nur eingeschränkt gilt. */
export type Gap =
  | { reason: 'unknown-branch'; branches: string[] }
  | { reason: 'no-snapshots' }
  | { reason: 'shallow' }
  | { reason: 'unreadable'; count: number }
  | { reason: 'rewritten'; count: number }

export interface Course {
  /** Die Zeitpunkte, an denen sich etwas änderte, die ältesten zuerst. */
  moments: Moment[]
  gaps: Gap[]
}

interface Dated<T> {
  at: number
  value: T
}
/** Der letzte Stand bis `at`; `sorted` beginnt mit dem ältesten. */
const latest = <T>(sorted: readonly Dated<T>[], at: number): T | undefined =>
  sorted.findLast((one) => one.at <= at)?.value

/** Um so viel darf eine Datei älter sein als ihr Eintrag in `lauf.json`, bevor ihr Inhalt als nachgereicht gilt. */
const LATE_MS = 600_000

const isPresent = <T>(value: T | undefined): value is T => value !== undefined

/** Alte Stände sind nachsichtig zu lesen: Ein Feld, das heute anders heißt, nimmt nicht die ganze Datei mit. */
function runIn(text: string | undefined): Run | undefined {
  const json = parseJson(text ?? '')
  return json.problem === undefined ? readLenient(runSchema, json.value, 'lauf.json').value : undefined
}

const dated = <T>(snapshots: readonly Snapshot[], read: (text: string | undefined) => T | undefined): Dated<T>[] =>
  snapshots.flatMap(({ at, text }) => {
    const value = read(text)
    return value === undefined ? [] : [{ at, value }]
  })

const keyOf = ({ ref, file }: Place): string => `${ref}:${file}`
const placeOf = ({ branch, file }: Entry): Place | undefined => (branch && file ? { ref: branch, file } : undefined)

/** Jede Datei, die irgendein Stand von `lauf.json` einem Fachbereich zuschreibt, einmal. */
const placesIn = (runs: readonly Run[]): Map<string, Place> =>
  new Map(
    runs
      .flatMap(({ departments }) => departments.map(placeOf))
      .filter(isPresent)
      .map((place) => [keyOf(place), place])
  )

/** Ein Fachbereich ohne Angaben: Mit ihm zeigt sich, ob eine Datei für sich zu lesen ist. */
const blank = ({ ref, file }: Place): Entry => ({
  id: basename(file),
  branch: ref,
  file,
  packages: [],
  findings: [],
  questions: []
})

/** Die lesbaren Stände der Dateien der Fachbereiche und was dabei auffiel. */
function filesOf(reader: HistoryReader, places: ReadonlyMap<string, Place>) {
  const wanted = [...places.values()]
  const read = reader.read(wanted)
  const texts = wanted.map((place, at) =>
    dated(read[at] ?? [], (text) =>
      text !== undefined && readDepartment(blank(place), () => text).problem === undefined ? text : undefined
    )
  )
  return {
    texts: new Map(wanted.map((place, at) => [keyOf(place), texts[at] ?? []])),
    snapshots: read.flatMap((one) => one ?? []),
    unknown: wanted.filter((_, at) => read[at] === undefined).map(({ ref }) => ref)
  }
}

/** Wann `lauf.json` eine Datei zum ersten Mal nannte, die es da schon länger gab. */
function lateIn(runs: readonly Dated<Run>[], texts: ReadonlyMap<string, readonly Dated<string>[]>): Set<number> {
  const named = new Map<string, number>()
  for (const { at, value } of runs) for (const key of placesIn([value]).keys()) if (!named.has(key)) named.set(key, at)
  return new Set([...named].flatMap(([key, at]) => (at - (texts.get(key)?.[0]?.at ?? at) > LATE_MS ? [at] : [])))
}

/** Zeitpunkte ohne Doppel; gleiche Commit-Zeit auf zwei Branches ist ein Zeitpunkt mit beiden Ständen. */
const timesOf = (sources: readonly (readonly Dated<unknown>[])[], from: number, now: number): number[] =>
  [...new Set(sources.flatMap((one) => one.map(({ at }) => at)))]
    .map((at) => Math.max(at, from))
    .filter((at, index, all) => at <= now && all.indexOf(at) === index)
    .toSorted((a, b) => a - b)

const counted = (reason: 'unreadable' | 'rewritten', count: number): Gap[] => (count ? [{ reason, count }] : [])

/**
 * Der Verlauf bis `now`. `lead` nennt, wo `lauf.json` liegt. Die Beobachtung beginnt mit deren erstem Schnappschuss; in
 * einem flachen Klon erst dort, wo jede Datei einen hat, sonst sähe der Rand des Klons wie eine Ankunft aus.
 */
export function courseOf(lead: Place, reader: HistoryReader, now: number): Course {
  const [own] = reader.read([lead])
  if (!own) return { moments: [], gaps: [{ reason: 'unknown-branch', branches: [lead.ref] }] }
  const runs = dated(own, runIn)
  const { texts, snapshots, unknown } = filesOf(reader, placesIn(runs.map(({ value }) => value)))
  const shallow = reader.isShallow()
  const all = [...own, ...snapshots]
  const lost = all.length - runs.length - [...texts.values()].flat().length
  const gaps: Gap[] = [
    ...(shallow ? [{ reason: 'shallow' as const }] : []),
    ...(unknown.length ? [{ reason: 'unknown-branch' as const, branches: [...new Set(unknown)].toSorted() }] : []),
    ...counted('unreadable', lost),
    ...counted('rewritten', all.filter(({ rewritten }) => rewritten).length)
  ]
  const first = runs[0]
  if (!first || first.at > now) return { moments: [], gaps: [...gaps, { reason: 'no-snapshots' }] }
  const starts = [...texts.values()].flatMap(([one]) => one?.at ?? [])
  const from = shallow ? Math.max(first.at, ...starts) : first.at
  const late = lateIn(runs, texts)
  const moments = timesOf([runs, ...texts.values()], from, now).flatMap((at) => {
    const run = latest(runs, at)
    const read = (ref: string, file: string) => latest(texts.get(keyOf({ ref, file })) ?? [], at)
    if (!run) return []
    const departments = run.departments.map((entry) => readDepartment(entry, read))
    return [{ at, run, departments, ...(late.has(at) && { late: true }) }]
  })
  return { moments, gaps }
}
