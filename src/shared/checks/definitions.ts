/**
 * Die Checkdefinitionen eines Projekts (checks/01): je Check eine YAML-Datei unter `.minimap/checks/`, die auf ein
 * Skript (`run`) oder auf weitere Checks (`checks`) zeigt, einen Befehl nennt (`command`) oder sagt, was ein Mensch
 * ansehen soll (`confirm`) oder wie er in der CI heißt (`remote`). Der Dateiname ist der Name. Hier wird nur gelesen und geprüft; ein Fehler nennt Datei und
 * Feld, und was nicht von ihm abhängt, bleibt nutzbar. Rein.
 */
import * as v from 'valibot'
import { parseDocument } from 'yaml'
import { isRecord } from '../util/as-object'
import { relativePath } from '../workflow/paths'
import { serviceActionSchema } from '../workflows/service'
import {
  CHECK_EVENTS,
  CHECK_NAME,
  checkFileOf,
  type CheckDefinition,
  type CheckEvent,
  type CheckProblem,
  type CheckTags,
  type Checks,
  type RemoteCheck
} from './model'

/** Die Zeitgrenze ohne Angabe: die eines Skriptschritts. */
const DEFAULT_TIMEOUT_MS = 60_000
const LONGEST_MS = 24 * 3_600_000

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
const word = (most: number) => v.pipe(v.string(), v.trim(), v.nonEmpty(), v.maxLength(most))
/** Ein Pfad im Projekt; Sterne stehen für beliebige Namen, `**` auch für Ordner. */
const isPattern = (value: string) => {
  const plain = value.replace(/\*+/g, 'x')
  return relativePath(plain) === plain
}
const ONE_OF = ['run', 'command', 'checks', 'confirm', 'remote']
const FIELDS = {
  title: word(200),
  run: v.string(),
  /** Eine Zeile, wie die Workflow Runtime sie als Befehl annimmt. */
  command: v.pipe(
    v.string(),
    v.trim(),
    v.check((target) => !/[\r\n]/.test(target) && v.is(serviceActionSchema, { kind: 'command', target }))
  ),
  checks: list(v.pipe(v.string(), v.regex(CHECK_NAME))),
  confirm: word(2000),
  remote: word(300),
  category: word(50),
  labels: list(word(50)),
  covers: list(v.pipe(v.string(), v.maxLength(500), v.check(isPattern))),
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
function scriptProblem(run: string): CheckProblem['reason'] | undefined {
  if (relativePath(run) !== run) return 'outside'
  return SCRIPT.test(run) ? undefined : 'value'
}

function fieldProblems(raw: Record<string, unknown>): Omit<CheckProblem, 'file'>[] {
  const problems: Omit<CheckProblem, 'file'>[] = []
  for (const [field, value] of Object.entries(raw)) {
    if (!Object.hasOwn(FIELDS, field)) problems.push({ field, reason: 'field' })
    else if (!v.is(FIELDS[field as keyof typeof FIELDS], value)) problems.push({ field, reason: 'value' })
  }
  if (ONE_OF.filter((field) => field in raw).length !== 1) problems.push({ reason: 'choice' })
  // Eine Gruppe wartet auf ihre Checks, deren Grenzen gelten; ein Mensch hat Zeit.
  else if (!('run' in raw || 'command' in raw) && 'timeout' in raw) problems.push({ field: 'timeout', reason: 'field' })
  // Was woanders läuft, startet Minimap auch nicht von selbst.
  if ('remote' in raw && 'on' in raw) problems.push({ field: 'on', reason: 'field' })
  return problems
}

const isEvent = (value: string): value is CheckEvent => (CHECK_EVENTS as readonly string[]).includes(value)

const tagsOf = ({ category, labels, covers }: Fields): CheckTags => ({
  ...(category !== undefined && { category }),
  ...(labels && { labels }),
  ...(covers && { covers })
})

function definitionOf(name: string, fields: Fields): CheckDefinition | RemoteCheck {
  const { title = name, run, command, checks = [], confirm, on = [], timeout, required = false } = fields
  if (fields.remote !== undefined) return { name, title, required, ...tagsOf(fields), remote: fields.remote }
  const base = { name, title, on: on.filter(isEvent), required, ...tagsOf(fields) }
  if (confirm !== undefined) return { ...base, confirm }
  const timeoutMs = (timeout && duration(timeout)) || DEFAULT_TIMEOUT_MS
  if (command !== undefined) return { ...base, command, timeoutMs }
  return run === undefined ? { ...base, checks } : { ...base, run, timeoutMs }
}

/** Eine Datei für sich; Verweise auf andere Checks prüft `readChecks`. */
function readOne(file: string, text: string): CheckDefinition | RemoteCheck | CheckProblem[] {
  const name = file.replace(/\.yaml$/, '')
  if (name === file || !CHECK_NAME.test(name)) return [{ file, reason: 'name' }]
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
export function readChecks(
  files: readonly { file: string; text: string }[],
  scripts: Pick<ReadonlySet<string>, 'has'>
): Checks {
  const known = new Map<string, CheckDefinition>()
  const problems: CheckProblem[] = []
  const remotes: RemoteCheck[] = []
  for (const { file, text } of files) {
    const read = readOne(file, text)
    if (Array.isArray(read)) problems.push(...read)
    else if ('run' in read && !scripts.has(read.run)) problems.push({ file, field: 'run', reason: 'script' })
    else if ('remote' in read) remotes.push(read)
    else known.set(read.name, read)
  }
  for (const name of cyclic(known)) {
    known.delete(name)
    problems.push({ file: checkFileOf(name), field: 'checks', reason: 'cycle' })
  }
  // Fällt eine Gruppe weg, gelten auch die nicht mehr, die sie nennen.
  for (let changed = true; changed;) {
    changed = false
    for (const one of known.values()) {
      if (!('checks' in one) || one.checks.every((name) => known.has(name))) continue
      known.delete(one.name)
      problems.push({ file: checkFileOf(one.name), field: 'checks', reason: 'check' })
      changed = true
    }
  }
  return { checks: [...known.values()], remotes, problems }
}

/** Die Skripte, auf die diese Dateien zeigen, soweit sie sich lesen lassen. */
export function scriptsNamed(files: readonly { file: string; text: string }[]): string[] {
  const reads = files.map(({ file, text }) => readOne(file, text))
  return [...new Set(reads.flatMap((read) => ('run' in read ? [read.run] : [])))]
}
