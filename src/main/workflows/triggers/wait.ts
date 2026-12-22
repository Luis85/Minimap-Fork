/**
 * Warteknoten ohne Session (architecture/129): Ein Zeitgeber bleibt an der Uhr (`tick`). Ein Ereignis weckt die
 * übrigen, die Prüfung entscheidet wie beim Auslöser: Kurzformen mit Zustand lesen ihn danach einmal und vergleichen
 * mit dem Stempel der Frage; `kind: 'event'` merkt sich als Stempel den Cursor beim Warten und nimmt das erste passende
 * Ereignis danach. Beim Öffnen der Umgebung einmal derselbe Vergleich, für `kind: 'event'` über `events.since`.
 */
import * as v from 'valibot'
import { eventIdSchema } from '../../../shared/brands'
import type { CoreEvent } from '../../../shared/contract/events'
import {
  observedWaitSchema,
  waitMarker as marker,
  automaticQuestion,
  detects,
  type ObservedWait
} from '../../../shared/workflows/triggers'
import { wakes, wakesOf } from '../../../shared/workflows/trigger-events'
import type { WorkflowExecutor } from '../executor'
import type { TriggerSources } from './sources'
import { waitsForDecision } from './decision-wait'
import type { createWorkflowRuns } from '../runs'
import type { createDispatch } from '../monitor/dispatch'
import type { WindowConnection } from '../../ports/connection'
import type { WorkflowRun } from '../../../shared/workflows/journal'
import { after } from './events'

/** Wann ein Warteknoten geprüft wird: von der Uhr, von einem Ereignis oder einmal beim Öffnen. */
type WaitCheck = { kind: 'tick' } | { kind: 'open' } | { kind: 'event'; event: CoreEvent }

type WaitSources = TriggerSources & { environment: string }

/** Ob ein Ereignis nach dem Cursor `stamp` zum Warteknoten passt; ohne gültigen Cursor jedes passende. */
function fits(sources: WaitSources, wait: ObservedWait, stamp: string, event: CoreEvent) {
  const cursor = v.safeParse(eventIdSchema, stamp)
  return after(event.id, cursor.success ? cursor.output : undefined) && wakes(event, wakesOf(wait, sources.environment))
}

/** Nachlesen für `kind: 'event'`: das erste passende Ereignis nach dem Cursor, höchstens eine Seite weit. */
async function replayed(sources: WaitSources, wait: ObservedWait, stamp: string) {
  const cursor = v.safeParse(eventIdSchema, stamp)
  if (!cursor.success || !sources.since) return false
  const page = await sources.since(cursor.output)
  return !('reason' in page) && page.events.some((event) => fits(sources, wait, stamp, event))
}

async function ready(sources: WaitSources, wait: ObservedWait, id: string, check: WaitCheck) {
  const parsed = v.safeParse(marker, id)
  if (!parsed.success) return false
  if (wait.kind === 'timer') return check.kind === 'tick' && sources.now() >= parsed.output.due
  if (check.kind === 'tick') return false
  const { stamp } = parsed.output
  if (wait.kind === 'event')
    return check.kind === 'event' ? fits(sources, wait, stamp, check.event) : replayed(sources, wait, stamp)
  if (check.kind === 'event' && !wakes(check.event, wakesOf(wait, sources.environment))) return false
  const current = await sources.read(wait)
  return current !== undefined && detects(wait.kind, stamp, current)
}

async function stampOf(sources: TriggerSources, wait: ObservedWait) {
  if (wait.kind === 'timer') return ''
  if (wait.kind === 'event') return sources.latest?.() ?? ''
  return sources.read(wait)
}

/** Eine Entscheidung (`decision-wait.ts`) liest der Port der Interaktionsseiten, nicht dieser Ausführer. */
export function waitExecutor(sources: TriggerSources): WorkflowExecutor {
  return {
    available: (node) => node.kind === 'human' && node.settings?.['wait'] !== undefined && !waitsForDecision(node),
    async execute({ node, command, questionId }) {
      const parsed = v.safeParse(observedWaitSchema, node.settings?.['wait'])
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
    const parsed = v.safeParse(observedWaitSchema, node?.settings?.['wait'])
    if (!parsed.success || !(await ready(sources, parsed.output, pending.questionId, check))) continue
    const { runId, revision, invocationId, questionId } = pending
    accept(
      runs.apply({ kind: 'answer', runId, revision, invocationId, questionId, answer: 'observed' }, last.sequence),
      page
    )
    // Die nächste Prüfung liest den neuen Prüfpunkt, bevor ein weiterer Zweig startet.
    return
  }
}
