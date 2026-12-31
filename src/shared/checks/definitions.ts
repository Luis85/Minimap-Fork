/**
 * Die Checkdefinitionen eines Projekts (checks/01): je Check eine YAML-Datei unter `.minimap/checks/`, die auf ein
 * Skript (`run`) oder auf weitere Checks (`checks`) zeigt, einen Befehl nennt (`command`) oder sagt, was ein Mensch
 * ansehen (`confirm`) oder lesen und annehmen soll (`document`) oder wie er in der CI heißt (`remote`). Der Dateiname ist der Name. Hier wird nur gelesen und geprüft; ein Fehler nennt Datei und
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
  type OpenGroup,
  type RemoteCheck
} from './model'

/** Die Zeitgrenze ohne Angabe: die eines Skriptschritts. */
const DEFAULT_TIMEOUT_MS = 60_000
const LONGEST_MS = 24 * 3_600_000

const SCRIPT = /^[a-zA-Z0-9._/-]+\.(?:js|cjs|mjs)$/
const DOCUMENT = /\.(?:md|markdown)$/i
const UNITS = { s: 1000, m: 60_000, h: 3_600_000 } as const

/** `90s`, `5m` oder `1h` in Millisekunden. */
function duration(value: string): number | undefined {
  const [, count, unit] = /^([1-9]\d{0,5})([smh])$/.exec(value) ?? []
  const ms = Number(count) * UNITS[unit as keyof typeof UNITS]
  return ms > 0 && ms <= LONGEST_MS ? ms : undefined
}

const maybeEmpty = <T extends v.GenericSchema>(item: T) =>
  v.pipe(
    v.array(item),
    v.maxLength(100),
    v.check((items) => new Set(items).size === items.length)
  )
const list = <T extends v.GenericSchema>(item: T) => v.pipe(maybeEmpty(item), v.nonEmpty())
const word = (most: number) => v.pipe(v.string(), v.trim(), v.nonEmpty(), v.maxLength(most))
/** Ein Pfad im Projekt; Sterne stehen für beliebige Namen, `**` auch für Ordner. */
const isPattern = (value: string) => {
  const plain = value.replace(/\*+/g, 'x')
  return relativePath(plain) === plain
}
/** Was ein Check tut: Genau eines dieser Felder steht da. */
export const ONE_OF = ['run', 'command', 'checks', 'confirm', 'document', 'remote']
const FIELDS = {
  title: word(200),
  run: v.string(),
  /** Eine Zeile, wie die Workflow Runtime sie als Befehl annimmt. */
  command: v.pipe(
    v.string(),
    v.trim(),
    v.check((target) => !/[\r\n]/.test(target) && v.is(serviceActionSchema, { kind: 'command', target }))
  ),
  /** Leer: Jeder Pull Request füllt die Gruppe (checks/25). */
  checks: maybeEmpty(v.pipe(v.string(), v.regex(CHECK_NAME))),
  confirm: word(2000),
  /** Der Pfad eines Markdown-Dokuments ab dem Projektordner. */
  document: v.pipe(v.string(), v.maxLength(500)),
  remote: word(300),
  category: word(50),
  labels: list(word(50)),
  covers: list(v.pipe(v.string(), v.maxLength(500), v.check(isPattern))),
  on: list(v.string()),
  timeout: v.pipe(
    v.string(),
    v.check((value) => duration(value) !== undefined)
  ),
  required: v.boolean(),
  group: v.pipe(v.string(), v.regex(CHECK_NAME))
}
const schema = v.partial(v.strictObject(FIELDS))
type Fields = v.InferOutput<typeof schema>
type Definition = CheckDefinition | RemoteCheck | OpenGroup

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

const isOpen = ({ checks }: Record<string, unknown>) => Array.isArray(checks) && !checks.length

function fieldProblems(raw: Record<string, unknown>): Omit<CheckProblem, 'file'>[] {
  const problems: Omit<CheckProblem, 'file'>[] = []
  for (const [field, value] of Object.entries(raw)) {
    if (!Object.hasOwn(FIELDS, field)) problems.push({ field, reason: 'field' })
    else if (!v.is(FIELDS[field as keyof typeof FIELDS], value)) problems.push({ field, reason: 'value' })
  }
  if (ONE_OF.filter((field) => field in raw).length !== 1) problems.push({ reason: 'choice' })
  // Eine Gruppe wartet auf ihre Checks, deren Grenzen gelten; ein Mensch hat Zeit.
  else if (!('run' in raw || 'command' in raw) && 'timeout' in raw) problems.push({ field: 'timeout', reason: 'field' })
  // Was woanders läuft, startet Minimap auch nicht von selbst; ein Dokument und eine offene Gruppe laufen gar nicht.
  if (('remote' in raw || 'document' in raw || isOpen(raw)) && 'on' in raw)
    problems.push({ field: 'on', reason: 'field' })
  return problems
}

const isEvent = (value: string): value is CheckEvent => (CHECK_EVENTS as readonly string[]).includes(value)

const tagsOf = ({ category, labels, covers, group }: Fields): CheckTags & { group?: string } => ({
  ...(group !== undefined && { group }),
  ...(category !== undefined && { category }),
  ...(labels && { labels }),
  ...(covers && { covers })
})

function definitionOf(name: string, fields: Fields): Definition {
  const { title = name, run, command, checks = [], confirm, on = [], timeout, required = false } = fields
  if (fields.remote !== undefined) return { name, title, required, ...tagsOf(fields), remote: fields.remote }
  if (isOpen(fields)) return { name, title, required, ...tagsOf(fields), open: true }
  const base = { name, title, on: on.filter(isEvent), required, ...tagsOf(fields) }
  if (confirm !== undefined) return { ...base, confirm }
  if (fields.document !== undefined) return { ...base, document: fields.document }
  const timeoutMs = (timeout && duration(timeout)) || DEFAULT_TIMEOUT_MS
  if (command !== undefined) return { ...base, command, timeoutMs }
  return run === undefined ? { ...base, checks } : { ...base, run, timeoutMs }
}

function documentProblem(document: string): CheckProblem['reason'] | undefined {
  if (relativePath(document) !== document) return 'outside'
  return DOCUMENT.test(document) ? undefined : 'value'
}

function pathProblems({ run, document }: Fields): Omit<CheckProblem, 'file'>[] {
  const script = run === undefined ? undefined : scriptProblem(run)
  const read = document === undefined ? undefined : documentProblem(document)
  return [...(script ? [{ field: 'run', reason: script }] : []), ...(read ? [{ field: 'document', reason: read }] : [])]
}

/** Eine Datei für sich; Verweise auf andere Checks prüft `readChecks`. */
function readOne(file: string, text: string): Definition | CheckProblem[] {
  const name = file.replace(/\.yaml$/, '')
  if (name === file || !CHECK_NAME.test(name)) return [{ file, reason: 'name' }]
  const raw = parsed(text)
  if (!raw) return [{ file, reason: 'yaml' }]
  const problems = fieldProblems(raw)
  const read = v.safeParse(schema, raw)
  if (read.success) {
    if (!(read.output.on ?? []).every(isEvent)) problems.push({ field: 'on', reason: 'event' })
    problems.push(...pathProblems(read.output))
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

/** Eine Datei mit einer Definition; `pull`, wenn sie bei einem Pull Request liegt (checks/20). */
export interface CheckFile {
  file: string
  text: string
  pull?: string
}

/**
 * Am Pull Request startet noch nichts von selbst: Einschalten lässt sich nur, was im Projekt steht. Auch eine offene Gruppe
 * gibt es nur dort; einer beitreten kann nur ein Check eines Pull Requests.
 */
function readFile({ file, text, pull }: CheckFile): ReturnType<typeof readOne> {
  const read = readOne(file, text)
  if (Array.isArray(read)) return pull === undefined ? read : read.map((problem) => ({ ...problem, pull }))
  if (pull === undefined) return 'group' in read ? [{ file, field: 'group', reason: 'field' }] : read
  if ('open' in read) return [{ file, pull, field: 'checks', reason: 'value' }]
  return 'on' in read && read.on.length ? [{ file, pull, field: 'on', reason: 'field' }] : { ...read, pull }
}

/** Nimmt die Gruppen heraus, die etwas nennen, das nicht gilt, und danach die, die eine solche nennen. */
function incomplete(known: Map<string, CheckDefinition>): CheckDefinition[] {
  const usable = (group: CheckDefinition, name: string) => {
    const one = known.get(name)
    // Ein Dokument beurteilt der Mensch für einen Commit, nicht in einem Lauf der Gruppe.
    return !!one && !('document' in one) && (group.pull !== undefined || one.pull === undefined)
  }
  const gone: CheckDefinition[] = []
  for (let changed = true; changed;) {
    changed = false
    for (const one of known.values()) {
      if (!('checks' in one) || one.checks.every((name) => usable(one, name))) continue
      known.delete(one.name)
      gone.push(one)
      changed = true
    }
  }
  return gone
}

/** Die Checks, die eine Gruppe nennen, die es nicht gibt oder die nicht offen ist. */
const ungrouped = (checks: readonly (CheckDefinition | RemoteCheck)[], groups: readonly OpenGroup[]) =>
  checks.filter(({ group }) => group !== undefined && !groups.some(({ name }) => name === group))

/**
 * `there`: welche der genannten Skripte und Dokumente es gibt, als Pfade ab dem Projekt. Die Checks eines Pull Requests dürfen in ihren
 * Gruppen die des Projekts nennen, nicht umgekehrt, und keinen ihrer Namen tragen.
 */
export function readChecks(files: readonly CheckFile[], there: Pick<ReadonlySet<string>, 'has'>): Checks {
  const known = new Map<string, CheckDefinition>()
  const problems: CheckProblem[] = []
  const remotes: RemoteCheck[] = []
  const groups: OpenGroup[] = []
  const project = new Set(files.filter(({ pull }) => pull === undefined).map(({ file }) => file))
  const problem = (one: Pick<CheckDefinition, 'name' | 'pull'>, more: Pick<CheckProblem, 'field' | 'reason'>) =>
    problems.push({ file: checkFileOf(one.name), ...(one.pull !== undefined && { pull: one.pull }), ...more })
  for (const one of files) {
    const read = readFile(one)
    if (Array.isArray(read)) problems.push(...read)
    else if (one.pull !== undefined && project.has(one.file)) problem(read, { reason: 'project' })
    else if ('run' in read && !there.has(read.run)) problem(read, { field: 'run', reason: 'script' })
    else if ('document' in read && !there.has(read.document)) problem(read, { field: 'document', reason: 'document' })
    else if ('remote' in read) remotes.push(read)
    else if ('open' in read) groups.push(read)
    else known.set(read.name, read)
  }
  for (const name of cyclic(known)) {
    problem(known.get(name)!, { field: 'checks', reason: 'cycle' })
    known.delete(name)
  }
  for (const one of incomplete(known)) problem(one, { field: 'checks', reason: 'check' })
  const checks = [...known.values()]
  // Er gilt trotzdem und steht für sich: Ein älterer Branch kennt eine neue Gruppe noch nicht.
  for (const one of ungrouped([...checks, ...remotes], groups)) problem(one, { field: 'group', reason: 'group' })
  return { checks, remotes, groups, problems }
}

/** Die Skripte und Dokumente, auf die diese Dateien zeigen, soweit sie sich lesen lassen. */
export function filesNamed(files: readonly CheckFile[]): string[] {
  const reads = files.map(({ file, text }) => readOne(file, text))
  return [
    ...new Set(
      reads.flatMap((read) => {
        if ('run' in read) return [read.run]
        return 'document' in read ? [read.document] : []
      })
    )
  ]
}
