import * as v from 'valibot'
import { eventIdSchema, type AbsolutePath } from '../../../shared/brands'
import { PAUSE_REASONS } from '../../../shared/contract/workflow-runs'
import { triggerSchema } from '../../../shared/workflows/triggers'
import { APP_FILES, type AppData } from '../../ports/app-data'
import type { EventSink } from '../../ports/event-sink'
import type { PayloadOf } from '../../../shared/contract/events'

const text = v.pipe(v.string(), v.nonEmpty())
const count = v.pipe(v.number(), v.safeInteger(), v.minValue(0))
const activation = v.strictObject({
  id: text,
  version: text,
  file: text,
  actor: text,
  environment: text,
  keys: v.array(text),
  trigger: triggerSchema,
  nonce: text,
  stamp: v.string(),
  completed: v.array(text),
  next: count,
  missed: count,
  status: v.picklist(['active', 'paused', 'waiting']),
  /**
   * Bis wohin die Aktivierung das Journal der Ereignisse kennt (architecture/129): Beim Öffnen der Umgebung liest sie
   * ab hier nach (`events.since`). Fehlt er (ältere Ablage, noch kein Ereignis), gilt nur der Vergleich mit `stamp`.
   */
  cursor: v.optional(eventIdSchema),
  /** Warum eine Aktivierung ausgesetzt ist, wenn nicht wegen Fassung oder Rechten. */
  reason: v.optional(v.picklist(PAUSE_REASONS))
})
const schema = v.strictObject({ actor: v.pipe(text, v.regex(/^human:[a-f0-9-]{36}$/)), entries: v.array(activation) })
export type Activation = v.InferOutput<typeof activation>
type Data = v.InferOutput<typeof schema>
const file = APP_FILES.workflowTriggers

function parse(value: unknown) {
  const result = v.safeParse(schema, value)
  if (!result.success) return undefined
  const keys = result.output.entries.map((e) => JSON.stringify([e.environment, e.id]))
  return new Set(keys).size === keys.length ? result.output : undefined
}

type State = PayloadOf<'workflow.activation-changed'>['state']
type Workflow = PayloadOf<'workflow.activation-changed'>['workflow']

/** Der Zustand je Workflow dieser Umgebung; `waiting` (Nachholen wartet auf eine Entscheidung) löst nicht aus. */
function statesOf(entries: readonly Activation[], environment: AbsolutePath) {
  const local = entries.filter((entry) => entry.environment === environment)
  return new Map(local.map((entry) => [entry.id, entry.status === 'active' ? 'active' : 'paused'] as const))
}

/** Was sich je Workflow geändert hat; ein entfernter ist `off`. */
function changes(before: Map<string, State>, after: Map<string, State>): Array<[string, State]> {
  const result: Array<[string, State]> = []
  for (const [id, state] of after) if (before.get(id) !== state) result.push([id, state])
  for (const id of before.keys()) if (!after.has(id)) result.push([id, 'off'])
  return result
}

export function createActivations(data: AppData, environment: AbsolutePath, events?: Pick<EventSink, 'publish'>) {
  function read() {
    const result = data.readChecked(file)
    if (!result.ok) return undefined
    if (result.value === undefined) return { actor: '', entries: [] }
    const current = parse(result.value)
    if (!current) return undefined
    return { actor: current.actor, entries: current.entries.filter((entry) => entry.environment === environment) }
  }
  function write(update: (project: Data) => boolean) {
    let saved = false
    let changed: Array<[string, State]> = []
    try {
      if (!data.readChecked(file).ok) return false
      data.update(file, (value) => {
        const current: Data | undefined =
          value === undefined ? { actor: 'human:' + crypto.randomUUID(), entries: [] } : parse(value)
        const before = statesOf(current?.entries ?? [], environment)
        if (!current || !update(current) || !v.is(schema, current)) return undefined
        saved = true
        changed = changes(before, statesOf(current.entries, environment))
        return current
      })
    } catch {
      return false
    }
    // Nach dem Schreiben der Aktivierungen (architecture/128).
    for (const [workflow, state] of changed)
      events?.publish('workflow.activation-changed', { environment, workflow: workflow as Workflow, state })
    return saved
  }
  function identify() {
    const current = read()
    if (!current || current.actor) return current
    return write(() => true) ? read() : undefined
  }
  function register(entry: Activation, expected: Activation[]) {
    return write((current) => {
      if (current.actor !== entry.actor) return false
      // Die Zyklusprüfung gilt nur für die gerade gelesene Menge. Zwei Fenster
      // dürfen gemeinsam keinen Kreis aus zwei einzeln erlaubten Regeln bauen.
      const currentProject = current.entries.filter((e) => e.environment === environment)
      if (currentProject.length !== expected.length || currentProject.some((e, i) => expected[i]?.nonce !== e.nonce))
        return false
      current.entries = current.entries.filter((item) => item.environment !== environment || item.id !== entry.id)
      current.entries.push(entry)
      return true
    })
  }
  function replace(entry: Activation, patch: Partial<Activation>) {
    const next = { ...entry, ...patch, nonce: crypto.randomUUID() }
    const stored = write((current) => {
      const index = current.entries.findIndex((item) => item.environment === environment && item.nonce === entry.nonce)
      if (index < 0 || current.actor !== entry.actor) return false
      current.entries[index] = next
      return true
    })
    return stored ? next : undefined
  }
  function remove(target: string) {
    return write((current) => {
      current.entries = current.entries.filter((item) => item.environment !== environment || item.file !== target)
      return true
    })
  }
  return { read, identify, register, replace, remove }
}
