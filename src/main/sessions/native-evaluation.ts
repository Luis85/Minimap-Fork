/** Auswertung eines bestätigten Laufs nach dem Eintrag im Verlauf (agent-harness/15). */
import { interventionsOf } from './harness-native'
import type { NativeEvent } from '../../shared/sessions/native-session'
import type { NativeEntry } from './native-store'

import type { Evaluation } from './run-journal'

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

export function nativeEvaluation(entry: Pick<NativeEntry, 'conversation'>, event: NativeEvent): Evaluation | undefined {
  const end = outcome(entry, event)
  if (!end) return
  const turn = entry.conversation.history.at(-1)
  const durationMs = duration(turn, event)
  const interventions: Evaluation['interventions'] = interventionsOf(entry, end.runId)
  let usage: Extract<NativeEvent, { kind: 'usage' }> | undefined
  for (const item of turn?.events ?? []) {
    if (!('runId' in item) || item.runId !== end.runId) continue
    if (item.kind === 'usage') usage = item
    if (item.kind === 'steered' || item.kind === 'resolved') interventions.push(item.kind)
  }
  return {
    ...end,
    durationMs,
    inputTokens: usage?.inputTokens ?? null,
    outputTokens: usage?.outputTokens ?? null,
    costUSD: usage?.costUSD ?? null,
    interventions,
    limits: limits(event)
  }
}
