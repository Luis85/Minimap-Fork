import * as v from 'valibot'
import { isFullHash } from '../git/history'
import type { CheckTabState } from '../studio/check-tab'
import type { WorkflowRun } from '../workflows/journal'
import type { ReviewOptions } from './review-overview'
import type { Ticket } from './model'

const name = v.pipe(v.string(), v.nonEmpty(), v.maxLength(128))
export const repeatSchema = v.strictObject({
  path: v.pipe(v.string(), v.nonEmpty(), v.maxLength(4096)),
  hash: v.pipe(v.string(), v.nonEmpty(), v.maxLength(256)),
  index: v.pipe(v.number(), v.safeInteger(), v.minValue(0)),
  head: v.pipe(v.string(), v.check(isFullHash)),
  id: name,
  version: name
})
export type RepeatInput = v.InferOutput<typeof repeatSchema>
export function repeatInput(ticket: Ticket, index: number, head: string | null | undefined): RepeatInput | undefined {
  const ref = ticket.criteria[index]?.plan?.reference
  if (ref?.kind !== 'workflow' || !head || !isFullHash(head)) return
  return { path: ticket.path, hash: ticket.hash, index, head, id: ref.id, version: ref.version }
}

export function studioTarget(state: CheckTabState | null, sessions: readonly string[], now: number) {
  if (state?.state === 'active' && state.expiresAt > now && sessions.includes(state.session)) return state.tabId
  return
}

export function repeatOutcome(status: WorkflowRun['checkpoints'][number]['state']['status']) {
  switch (status) {
    case 'completed':
      return 'passed'
    case 'cancelled':
    case 'stopped':
      return 'cancelled'
    case 'running':
    case 'paused':
    case 'waiting':
      return 'running'
    default:
      return 'failed'
  }
}
export interface Repetition {
  input: RepeatInput
  outcome: ReturnType<typeof repeatOutcome>
  runId: string
}

/** Das Journal liefert die jüngste Ausführung zuerst. Keine Übernahme aus
 * abweichenden Definitionen, fremden Tickets oder einer anderen Zeilenfolge. */
export function repetitions(ticket: Ticket, items: readonly { run: WorkflowRun }[]) {
  const byIndex = new Map<number, Repetition>()
  for (const { run } of items) {
    const input = run.review
    const point = run.checkpoints.at(-1)
    if (!input || !point || run.source || byIndex.has(input.index)) continue
    if (run.approved?.id !== input.id || run.approved.version !== input.version) continue
    if (!matches(ticket, input)) continue
    byIndex.set(input.index, { input, runId: run.runId, outcome: repeatOutcome(point.state.status) })
  }
  return byIndex
}
function matches(ticket: Ticket, input: RepeatInput) {
  const ref = repeatInput(ticket, input.index, input.head)
  return (
    ref && ref.path === input.path && ref.hash === input.hash && ref.id === input.id && ref.version === input.version
  )
}

export function repeatOptions(
  ticket: Ticket,
  results: Iterable<Repetition>,
  options: ReviewOptions = {}
): ReviewOptions {
  const checks = new Map(options.checks)
  for (const { input, outcome, runId } of results) {
    if (!matches(ticket, input)) continue
    const item = ticket.criteria[input.index]!
    checks.set(item, [
      ...(checks.get(item) ?? []),
      { source: 'automation', text: input.id + '@' + input.version, commit: input.head, outcome, runId }
    ])
  }
  return { ...options, checks }
}
