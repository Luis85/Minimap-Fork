/**
 * Warteknoten ohne Session (architecture/129): Ein Zeitgeber bleibt an der Uhr (`tick`). Ein Ereignis weckt die
 * übrigen, die Prüfung entscheidet wie beim Auslöser: Kurzformen mit Zustand lesen ihn danach einmal und vergleichen
 * mit dem Stempel der Frage; `kind: 'event'` merkt sich als Stempel den Cursor beim Warten und nimmt das erste passende
 * Ereignis danach. Beim Öffnen der Umgebung einmal derselbe Vergleich, für `kind: 'event'` über `events.since`.
 */
import * as v from 'valibot'
import { eventIdSchema, type EventId } from '../../../shared/brands'
import type { CoreEvent } from '../../../shared/contract/events'
import {
  waitSchema,
  waitMarker as marker,
  automaticQuestion,
  detects,
  type WaitFor
} from '../../../shared/workflows/triggers'
import { wakes, wakesOf } from '../../../shared/workflows/trigger-events'
import type { WorkflowExecutor } from '../executor'
import type { TriggerSources } from './sources'
import type { createWorkflowRuns } from '../runs'
import type { createDispatch } from '../monitor/dispatch'
import type { WindowConnection } from '../../ports/connection'
import type { WorkflowRun } from '../../../shared/workflows/journal'
import { matchesEvent } from './events'
import { scanWait } from './wait-journal'

/** Wann ein Warteknoten geprüft wird: von der Uhr, von einem Ereignis oder einmal beim Öffnen. */
type WaitCheck = { kind: 'tick' } | { kind: 'open' } | { kind: 'event'; event: CoreEvent }

type WaitSources = TriggerSources & {
  environment: string
  all?: WorkflowRun[]
  next?: Map<string, EventId>
  previous?: Map<string, EventId>
  owns?: () => boolean
}

async function eventReady(
  sources: WaitSources,
  wait: WaitFor,
  stamp: string,
  check: WaitCheck,
  key: string,
  all: WorkflowRun[]
) {
  const parsed = v.safeParse(eventIdSchema, stamp)
  const cursor = parsed.success ? parsed.output : undefined
  const matches = (event: CoreEvent) => matchesEvent(sources, sources.environment, wait, cursor, event, all)
  if (check.kind === 'event') return matches(check.event) ? check.event : false
  const start = sources.previous?.get(key) ?? (check.kind === 'open' ? cursor : undefined)
  if (!start || !sources.since) return false
  const result = await scanWait(start, sources.since, matches)
  if ('match' in result) return result.match
  if (result.reason === 'limit') sources.next?.set(key, result.cursor)
  return false
}

async function ready(
  sources: WaitSources,
  wait: WaitFor,
  id: string,
  check: WaitCheck,
  key: string,
  all: WorkflowRun[]
) {
  const parsed = v.safeParse(marker, id)
  if (!parsed.success) return false
  if (wait.kind === 'timer') return check.kind === 'tick' && sources.now() >= parsed.output.due
  const { stamp } = parsed.output
  if (wait.kind === 'event') return eventReady(sources, wait, stamp, check, key, all)
  if (check.kind === 'tick') return false
  if (check.kind === 'event' && !wakes(check.event, wakesOf(wait, sources.environment))) return false
  const current = await sources.read(wait)
  return current !== undefined && detects(wait.kind, stamp, current)
}

async function stampOf(sources: TriggerSources, wait: WaitFor) {
  if (wait.kind === 'timer') return ''
  if (wait.kind === 'event') return sources.latest?.() ?? ''
  return sources.read(wait)
}

export function waitExecutor(sources: TriggerSources): WorkflowExecutor {
  return {
    available: (node) => node.kind === 'human' && node.settings?.['wait'] !== undefined,
    async execute({ node, command, questionId }) {
      const parsed = v.safeParse(waitSchema, node.settings?.['wait'])
      if (!parsed.success) return { value: { kind: 'reject' } }
      const wait = parsed.output
      if (command.kind === 'resume') {
        if (!questionId || !automaticQuestion(questionId) || command.answer !== 'observed')
          return { value: { kind: 'reject' } }
        return { value: { kind: 'complete' } }
      }
      const stamp = await stampOf(sources, wait)
      if (stamp === undefined) return { value: { kind: 'fail' } }
      const due = wait.kind === 'timer' ? sources.now() + wait.minutes * 60000 : 0
      return { value: { kind: 'ask', questionId: JSON.stringify({ wait: true, stamp, due }) } }
    }
  }
}

export async function resumeWaits(
  sources: WaitSources,
  run: WorkflowRun,
  runs: ReturnType<typeof createWorkflowRuns>,
  accept: ReturnType<typeof createDispatch>['accept'],
  page: WindowConnection | undefined,
  check: WaitCheck
) {
  const last = run.checkpoints.at(-1)
  if (!last || ['paused', 'stopped', 'cancelled', 'completed'].includes(last.state.status)) return
  for (const pending of last.state.pending) {
    if (pending.status !== 'waiting' || !pending.questionId || !automaticQuestion(pending.questionId)) continue
    const node = run.definition.nodes.find((n) => n.id === pending.nodeId)
    const parsed = v.safeParse(waitSchema, node?.settings?.['wait'])
    if (!parsed.success) continue
    const key = JSON.stringify([pending.runId, pending.invocationId, pending.revision, pending.questionId])
    const match = await ready(sources, parsed.output, pending.questionId, check, key, sources.all ?? [run])
    if (!match || sources.owns?.() === false) continue
    if (typeof match !== 'boolean' && sources.accepts?.(match) === false) continue
    const { runId, revision, invocationId, questionId } = pending
    accept(
      runs.apply({ kind: 'answer', runId, revision, invocationId, questionId, answer: 'observed' }, last.sequence),
      page
    )
    // Die nächste Prüfung liest den neuen Prüfpunkt, bevor ein weiterer Zweig startet.
    return
  }
}
