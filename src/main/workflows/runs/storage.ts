import { hasCredentials } from '../../../shared/util/credentials'
import { caller, inheritedEnd, interruptChildren } from './family'
import { claimsUsed } from './used-answers'
import { ongoing } from './ongoing'
import { settled } from './retention'
import { olderRuns } from './older'
import * as v from 'valibot'
import { isRecord } from '../../../shared/util/as-object'
import type { AbsolutePath } from '../../../shared/brands'
import type { EngineCommand, EngineReason } from '../../../shared/workflows/engine'
import { restartedFrom, workflowRunSchema, type WorkflowRun } from '../../../shared/workflows/journal'
import type { WorkflowProfile } from '../../ports/workflow-profile'
import type { EventSink } from '../../ports/event-sink'
import { publishRunEvents, runEvents, type RunEvent } from './events'

export type Problem = {
  reason: EngineReason | 'conflict' | 'duplicate' | 'missing' | 'exists' | 'unavailable' | 'corrupt' | 'sensitive'
}
export type Change = { run: WorkflowRun; commands: EngineCommand[]; interrupted?: string[] } | Problem
export type ContainsSecret = (text: string) => boolean

// Benannte Referenzen bleiben im Modell. Aufgelöste Werte dürfen nie in eine Datei.
// Die lokale Geheimnisverwaltung erkennt ihre Werte auch in freien Texten.
const privateField =
  /(^|[.\-_])(authorization|password|passwd|secret|credentials?|(?:api|private)[_-]?key|(?:access|refresh|auth|bearer)?[_-]?token|cookie)$/i
export function sensitive(input: unknown, containsSecret: ContainsSecret): boolean {
  if (typeof input === 'string') return hasCredentials(input) || containsSecret(input)
  if (Array.isArray(input)) return input.some((value) => sensitive(value, containsSecret))
  if (!isRecord(input)) return false
  const label = input['name'] ?? input['key']
  if (typeof label === 'string' && privateField.test(label) && ('value' in input || 'default' in input)) return true
  return Object.entries(input).some(
    ([key, value]) => privateField.test(key) || containsSecret(key) || sensitive(value, containsSecret)
  )
}

function decode(value: { runs: { environment: string; run: WorkflowRun }[] } | undefined) {
  const runs = value?.runs ?? []
  const keys = runs.map(({ environment, run }) => JSON.stringify([environment, run.runId]))
  return keys.length === new Set(keys).size ? runs : undefined
}

function allowed(run: WorkflowRun, all: WorkflowRun[]) {
  const point = run.checkpoints.at(-1)
  if (!point) return false
  if (['stopped', 'cancelled'].includes(point.state.status)) return true
  return !caller(run) || !inheritedEnd(run, all)
}

/**
 * Ob der Lauf mit `expected` Prüfpunkten auf den Stand `prior` folgen darf, und welche Aufgerufenen mit ihm enden.
 * Der alte Prüfpunkt bleibt unverändert; nur der neue Lauf belegt, dass der Auftrag schon angenommen wurde, auch nach
 * einem App-Neustart.
 */
function admit(
  run: WorkflowRun,
  local: WorkflowRun[],
  { prior, expected }: { prior: number; expected: number }
): { interrupted: string[] } | Problem {
  if (prior !== expected) return { reason: expected === 0 ? 'exists' : 'conflict' }
  const source = run.source
  if (expected === 0 && source?.kind === 'restart' && local.some((item) => restartedFrom(item, source)))
    return { reason: 'duplicate' }
  // Zwei Läufe warteten auf dieselbe Antwort, und der andere war schneller (E322).
  if (claimsUsed(run, local)) return { reason: 'conflict' }
  if (!allowed(run, local)) return { reason: 'invalidTransition' }
  const interrupted = interruptChildren(run, local)
  return interrupted ? { interrupted } : { reason: 'invalidState' }
}

/** Was ein Schreiben zu melden hat: neue Prüfpunkte, und Läufe, die damit zu Ende gingen. */
interface Notes {
  reports: RunEvent[]
  over: WorkflowRun[]
}

export function createRunStorage(
  data: WorkflowProfile,
  environment: AbsolutePath,
  containsSecret: ContainsSecret,
  events?: Pick<EventSink, 'publish'>,
  /** Hört jeden Lauf, der mit diesem Schreiben zu Ende ging, bevor das Journal ihn irgendwann entfernt. */
  ended?: (run: WorkflowRun) => void
) {
  function list(): { runs: WorkflowRun[] } | Problem {
    const read = data.runs.read()
    if ('reason' in read) return read
    const entries = decode(read.value)
    if (!entries) return { reason: 'corrupt' }
    const runs = entries.filter((item) => item.environment === environment).map((item) => item.run)
    if (sensitive(runs, containsSecret)) return { reason: 'sensitive' }
    return { runs }
  }
  /** Die abgelegte Familie eines Laufs. Ein Geheimnis darin sperrt nur sie, nicht das Journal. */
  function kept(runId: string): WorkflowRun[] | Problem | undefined {
    const family = data.archive?.find(environment, runId)
    return family && sensitive(family, containsSecret) ? { reason: 'sensitive' } : family
  }
  function get(runId: string): { run: WorkflowRun } | Problem {
    const result = list()
    if ('reason' in result) return result
    const family = result.runs.some((r) => r.runId === runId) ? result.runs : (kept(runId) ?? [])
    if ('reason' in family) return family
    const run = family.find((r) => r.runId === runId)
    return run ? { run } : { reason: 'missing' }
  }

  /**
   * Holt zurück, was abgelegt ist und mit `run` weitergeht: ihn selbst oder den Lauf, von dem er stammt. Heraus kommen die
   * Läufe, deren Familien nach dem Schreiben aus den Tagesdateien gehen.
   */
  function thaw(entries: { environment: string; run: WorkflowRun }[], run: WorkflowRun): string[] | Problem {
    const back: string[] = []
    for (const id of [run.runId, run.source?.runId]) {
      const here = new Set(entries.flatMap((item) => (item.environment === environment ? [item.run.runId] : [])))
      if (id === undefined || here.has(id)) continue
      const family = kept(id)
      if (!family) continue
      if ('reason' in family) return family
      for (const one of family) if (!here.has(one.runId)) entries.push({ environment, run: one })
      back.push(id)
    }
    return back
  }

  /** Trägt den neuen Stand in `entries` ein und sammelt, was danach zu melden ist. */
  function enter(
    entries: { environment: string; run: WorkflowRun }[],
    run: WorkflowRun,
    expected: number,
    { reports, over }: Notes
  ): { interrupted: string[]; thawed: string[] } | Problem {
    const thawed = thaw(entries, run)
    if ('reason' in thawed) return thawed
    const index = entries.findIndex((item) => item.environment === environment && item.run.runId === run.runId)
    const local = entries.filter((item) => item.environment === environment).map((item) => item.run)
    // Vor `admit`: Es beendet die Aufgerufenen in `local`, gemeldet werden nur ihre neuen Prüfpunkte.
    const known = new Map(local.map((item) => [item.runId, item.checkpoints.length]))
    const admitted = admit(run, local, { prior: entries[index]?.run.checkpoints.length ?? 0, expected })
    if ('reason' in admitted) return admitted
    const { interrupted } = admitted
    const entry = { environment, run }
    if (index < 0) entries.push(entry)
    else entries[index] = entry
    // Erst der Lauf selbst, dann die Aufgerufenen, die mit ihm endeten; nur neue Prüfpunkte melden.
    for (const item of [run, ...local.filter((other) => interrupted.includes(other.runId))]) {
      if (events) reports.push(...runEvents(environment, item, item === run ? expected : (known.get(item.runId) ?? 0)))
      if (!ongoing(item)) over.push(item)
    }
    return { interrupted, thawed }
  }

  /** Erst ablegen, dann kürzen: Ohne Tagesdateien, oder wenn sie sich nicht schreiben lassen, bleiben alle im Journal. */
  function shortened<E extends { environment: string; run: WorkflowRun }>(entries: E[], run: WorkflowRun): E[] {
    const { stay, leave } = settled(entries, environment, run.checkpoints.at(-1)?.at ?? 0)
    return leave.length && data.archive?.add(environment, leave) ? stay : entries
  }

  // Das Journal liest und ersetzt in einem Zug. Erst nach erfolgreichem Ersetzen
  // erhält der Aufrufer die freizugebenden Aufträge. Ein neuerer Stand gewinnt immer.
  function save(change: Change, expected: number, notes: Notes): Change {
    if ('reason' in change) return change
    let result: Change = { reason: 'unavailable' }
    let thawed: string[] = []
    try {
      if (sensitive(change.run, containsSecret)) return { reason: 'sensitive' }
      const parsed = v.safeParse(workflowRunSchema, change.run)
      if (!parsed.success) return { reason: 'invalidState' }
      const run = parsed.output
      const saved = data.runs.change((current) => {
        const entries = decode(current)
        const entered = entries ? enter(entries, run, expected, notes) : { reason: 'corrupt' as const }
        if (!entries || 'reason' in entered) {
          result = 'reason' in entered ? entered : result
          return undefined
        }
        const { interrupted } = entered
        thawed = entered.thawed
        result = { run, commands: change.commands, ...(interrupted.length ? { interrupted } : {}) }
        return { runs: shortened(entries, run) }
      })
      if (saved === 'unavailable' || saved === 'corrupt') return { reason: saved }
      for (const id of thawed) data.archive?.drop(environment, id)
      return result
    } catch {
      return { reason: 'unavailable' }
    }
  }
  function commit(change: Change, expected: number): Change {
    const reports: RunEvent[] = []
    const over: WorkflowRun[] = []
    const result = save(change, expected, { reports, over })
    // Nach dem Schreiben des Journals, in der Folge der Prüfpunkte (architecture/128).
    if (events && 'run' in result) publishRunEvents(events, reports)
    if (ended && 'run' in result) for (const run of over) ended(run)
    return result
  }
  const older = olderRuns({
    data,
    environment,
    current() {
      const listed = list()
      return new Set('runs' in listed ? listed.runs.map(({ runId }) => runId) : [])
    },
    hidden: (run) => sensitive(run, containsSecret)
  })
  return { list, get, commit, older }
}
