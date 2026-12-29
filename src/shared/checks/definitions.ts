/**
 * Die Checkdefinitionen eines Projekts (checks/01): je Check eine YAML-Datei unter `.minimap/checks/`, die auf ein Skript
 * (`run`) oder auf weitere Checks (`checks`) zeigt. Der Dateiname ist der Name. Hier wird nur gelesen und geprüft; ein
 * Fehler nennt Datei und Feld, und was nicht von ihm abhängt, bleibt nutzbar. Rein.
 */
import * as v from 'valibot'
import { parseDocument } from 'yaml'
import { isRecord } from '../util/as-object'
import { relativePath } from '../workflow/paths'

export const CHECK_FOLDER = '.minimap/checks'
/** Die Ereignisse eines Pull Requests, die einen Check starten können, wie `on` sie nennt. */
export const CHECK_EVENTS = ['opened', 'ready-for-review'] as const
/** Die Zeitgrenze ohne Angabe: die eines Skriptschritts. */
export const DEFAULT_TIMEOUT_MS = 60_000
const LONGEST_MS = 24 * 3_600_000

export type CheckEvent = (typeof CHECK_EVENTS)[number]
interface CheckBase {
  /** Der Dateiname ohne Endung. */
  name: string
  title: string
  on: CheckEvent[]
  required: boolean
}
export type ScriptCheck = CheckBase & { run: string; timeoutMs: number }
export type CheckGroup = CheckBase & { checks: string[] }
export type CheckDefinition = ScriptCheck | CheckGroup

/**
 * Warum eine Definition nicht gilt: `name`, der Dateiname taugt nicht als Name; `yaml`, der Text ist keines; `field`, das
 * Feld gibt es nicht; `choice`, `run` und `checks` stehen beide da oder keines; `value`, der Wert passt nicht; `event`,
 * unbekanntes Ereignis; `outside`, der Pfad liegt nicht im Projekt; `script`, dort liegt kein Skript; `check`, diesen Check
 * gibt es nicht oder er gilt nicht; `cycle`, er enthält sich selbst; `unreadable`, die Datei ließ sich nicht lesen.
 */
export type CheckProblemReason =
  | 'name'
  | 'yaml'
  | 'field'
  | 'choice'
  | 'value'
  | 'event'
  | 'outside'
  | 'script'
  | 'check'
  | 'cycle'
  | 'unreadable'
export interface CheckProblem {
  file: string
  field?: string
  reason: CheckProblemReason
}
export interface Checks {
  checks: CheckDefinition[]
  problems: CheckProblem[]
}

const NAME = /^[a-z0-9][a-z0-9-]{0,63}$/
const SCRIPT = /^[a-zA-Z0-9._/-]+\.(?:js|cjs|mjs)$/
const UNITS = { s: 1000, m: 60_000, h: 3_600_000 } as const

/** `90s`, `5m` oder `1h` in Millisekunden. */
function duration(value: string): number | undefined {
  const [, count, unit] = /^([1-9]\d{0,5})([smh])$/.exec(value) ?? []
  const ms = Number(count) * UNITS[unit as keyof typeof UNITS]
  return ms > 0 && ms <= LONGEST_MS ? ms : undefined
}

const list = <T extends v.GenericSchema>(item: T) =>
  v.pipe(
    v.array(item),
    v.nonEmpty(),
    v.maxLength(100),
    v.check((items) => new Set(items).size === items.length)
  )
const FIELDS = {
  title: v.pipe(v.string(), v.trim(), v.nonEmpty(), v.maxLength(200)),
  run: v.string(),
  checks: list(v.pipe(v.string(), v.regex(NAME))),
  on: list(v.string()),
  timeout: v.pipe(
    v.string(),
    v.check((value) => duration(value) !== undefined)
  ),
  required: v.boolean()
}
const schema = v.partial(v.strictObject(FIELDS))
type Fields = v.InferOutput<typeof schema>

function parsed(text: string): Record<string, unknown> | undefined {
  const doc = parseDocument(text, { uniqueKeys: true })
  if (doc.errors.length) return undefined
  try {
    // Ohne Verweise in YAML: Eine Definition ist klein, und ein Verweis kann sie beliebig aufblähen.
    const value: unknown = doc.toJS({ maxAliasCount: 0 })
    return isRecord(value) ? value : undefined
  } catch {
    return undefined
  }
}

/** Der Pfad des Skripts oder warum er nicht geht; ob es dort liegt, weiß nur, wer die Dateien liest. */
function scriptProblem(run: string): CheckProblemReason | undefined {
  if (relativePath(run) !== run) return 'outside'
  return SCRIPT.test(run) ? undefined : 'value'
}

function fieldProblems(raw: Record<string, unknown>): Omit<CheckProblem, 'file'>[] {
  const problems: Omit<CheckProblem, 'file'>[] = []
  for (const [field, value] of Object.entries(raw)) {
    if (!Object.hasOwn(FIELDS, field)) problems.push({ field, reason: 'field' })
    else if (!v.is(FIELDS[field as keyof typeof FIELDS], value)) problems.push({ field, reason: 'value' })
  }
  if ('run' in raw === 'checks' in raw) problems.push({ reason: 'choice' })
  // Eine Gruppe wartet auf ihre Checks; deren Grenzen gelten.
  else if ('checks' in raw && 'timeout' in raw) problems.push({ field: 'timeout', reason: 'field' })
  return problems
}

const isEvent = (value: string): value is CheckEvent => (CHECK_EVENTS as readonly string[]).includes(value)

function definitionOf(name: string, { title = name, run, checks = [], on = [], timeout, required = false }: Fields) {
  const base = { name, title, on: on.filter(isEvent), required }
  if (run === undefined) return { ...base, checks }
  return { ...base, run, timeoutMs: (timeout && duration(timeout)) || DEFAULT_TIMEOUT_MS }
}

/** Eine Datei für sich; Verweise auf andere Checks prüft `readChecks`. */
function readOne(file: string, text: string): CheckDefinition | CheckProblem[] {
  const name = file.replace(/\.yaml$/, '')
  if (name === file || !NAME.test(name)) return [{ file, reason: 'name' }]
  const raw = parsed(text)
  if (!raw) return [{ file, reason: 'yaml' }]
  const problems = fieldProblems(raw)
  const read = v.safeParse(schema, raw)
  if (read.success) {
    const { on = [], run } = read.output
    if (!on.every(isEvent)) problems.push({ field: 'on', reason: 'event' })
    const reason = run === undefined ? undefined : scriptProblem(run)
    if (reason) problems.push({ field: 'run', reason })
    if (!problems.length) return definitionOf(name, read.output)
  }
  return problems.map((problem) => ({ file, ...problem }))
}

const fileOf = (name: string) => `${name}.yaml`

/** Die Checks, die sich selbst enthalten, auch über andere. */
function cyclic(known: ReadonlyMap<string, CheckDefinition>): Set<string> {
  const reaches = (from: string, target: string, seen: Set<string>): boolean => {
    const one = known.get(from)
    if (!one || !('checks' in one) || seen.has(from)) return false
    seen.add(from)
    return one.checks.some((next) => next === target || reaches(next, target, seen))
  }
  return new Set([...known.keys()].filter((name) => reaches(name, name, new Set())))
}

/** `scripts`: welche der genannten Skripte es gibt, als Pfade ab dem Projekt. */
export function readChecks(files: readonly { file: string; text: string }[], scripts: ReadonlySet<string>): Checks {
  const known = new Map<string, CheckDefinition>()
  const problems: CheckProblem[] = []
  for (const { file, text } of files) {
    const read = readOne(file, text)
    if (Array.isArray(read)) problems.push(...read)
    else if ('run' in read && !scripts.has(read.run)) problems.push({ file, field: 'run', reason: 'script' })
    else known.set(read.name, read)
  }
  for (const name of cyclic(known)) {
    known.delete(name)
    problems.push({ file: fileOf(name), field: 'checks', reason: 'cycle' })
  }
  // Fällt eine Gruppe weg, gelten auch die nicht mehr, die sie nennen.
  for (let changed = true; changed;) {
    changed = false
    for (const one of known.values()) {
      if (!('checks' in one) || one.checks.every((name) => known.has(name))) continue
      known.delete(one.name)
      problems.push({ file: fileOf(one.name), field: 'checks', reason: 'check' })
      changed = true
    }
  }
  return { checks: [...known.values()], problems }
}

/** Die Skripte, auf die diese Dateien zeigen, soweit sie sich lesen lassen. */
export function scriptsNamed(files: readonly { file: string; text: string }[]): string[] {
  const reads = files.map(({ file, text }) => readOne(file, text))
  return [...new Set(reads.flatMap((read) => ('run' in read ? [read.run] : [])))]
}
