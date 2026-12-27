/** Auswertung eines bestätigten Laufs nach dem Eintrag im Verlauf (agent-harness/15). */
import type { NativeEvent } from '../../shared/sessions/native-session'
import type { NativeEntry } from './native-store'

import type { Evaluation } from './run-journal'
import type { ReviewMeasurement } from '../ports/native-agent-provider'

function outcome(
  entry: Pick<NativeEntry, 'conversation'>,
  event: NativeEvent
): Pick<Evaluation, 'runId' | 'result'> | undefined {
  if (event.kind === 'completed' || event.kind === 'interrupted' || event.kind === 'failed')
    return { runId: event.runId, result: event.kind }
  if (event.kind !== 'closed' && event.kind !== 'connection-lost') return
  // Eine wieder geöffnete Session behält das unbekannte Ergebnis ihres früheren Laufs.
  const { lastRun } = entry.conversation.snapshot
  if (lastRun?.result.kind !== 'unknown') return
  const previous = entry.conversation.history
    .at(-1)
    ?.events.findLast(
      (item) =>
        item.sequence < event.sequence &&
        (item.kind === 'started' || item.kind === 'closed' || item.kind === 'connection-lost')
    )
  if (previous?.kind === 'started' && previous.runId === lastRun.runId)
    return { runId: lastRun.runId, result: 'unknown' }
}

function limits(event: NativeEvent): Evaluation['limits'] {
  if (event.kind !== 'failed') return []
  if (event.reason === 'step-limit') return ['steps']
  if (event.reason === 'cost-limit') return ['cost']
  if (event.reason === 'time-limit' || event.reason === 'timeout') return ['time']
  return []
}

function duration(turn: NativeEntry['conversation']['history'][number] | undefined, event: NativeEvent) {
  const at = turn?.observed?.[event.sequence]
  const start = turn?.submittedAt
  return at != null && start != null && at >= start ? at - start : null
}

export type Observations = { actions: Evaluation['interventions']; timedOut: boolean }

export function nativeEvaluation(
  entry: Pick<NativeEntry, 'conversation'>,
  event: NativeEvent,
  measurement?: ReviewMeasurement,
  observed?: Observations
): Evaluation | undefined {
  const end = outcome(entry, event)
  if (!end) return
  const turn = entry.conversation.history.at(-1)
  const durationMs = duration(turn, event)
  const { interventions, usage } = details(turn, end.runId, measurement, observed)
  return {
    ...end,
    durationMs,
    inputTokens: usage?.inputTokens ?? null,
    outputTokens: usage?.outputTokens ?? null,
    costUSD: usage?.costUSD ?? null,
    interventions,
    limits: observed?.timedOut ? ['time'] : limits(event)
  }
}

function details(
  turn: NativeEntry['conversation']['history'][number] | undefined,
  run: string,
  measurement?: ReviewMeasurement,
  observed?: Observations
) {
  const interventions = [...(observed?.actions ?? [])]
  let usage: ReviewMeasurement | Extract<NativeEvent, { kind: 'usage' }> | undefined = measurement
  for (const item of turn?.events ?? []) {
    if (!('runId' in item) || item.runId !== run) continue
    if (item.kind === 'usage') usage = item
    if (item.kind === 'steered' || item.kind === 'resolved') interventions.push(item.kind)
  }
  return { interventions, usage }
}
