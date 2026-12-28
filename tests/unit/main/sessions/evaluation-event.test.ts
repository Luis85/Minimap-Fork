import * as v from 'valibot'
import { expect, it } from 'vitest'
import { publishEvaluation } from '@src/main/sessions/session-events'
import { evaluation } from '@src/shared/harness/evaluation'
import { absolutePath } from '@src/shared/brands'
import { coreEventEntry } from '@src/shared/contract/events'
import { expectEvent, expectNoEvent, recordingEvents } from '@tests/fakes/event-sink'
import { sid } from '@tests/fakes/session-id'

const name = 'session.run-evaluated'
const root = absolutePath('/demo')
const session = { id: sid('session'), origin: {}, place: { environment: root, cwd: root } }
const runId = '1c2a0792-e2ae-4ad3-af94-652d0a6ae950'

it('unterscheidet auch bei den Kosten null von einem echten Nullwert', () => {
  const sink = recordingEvents()
  publishEvaluation(sink, session, {
    runId,
    result: 'interrupted',
    durationMs: null,
    inputTokens: null,
    outputTokens: 0,
    costUSD: 0,
    interventions: ['resolved'],
    limits: ['steps', 'cost']
  })
  expectEvent(sink, name, {
    durationMs: 'unknown',
    inputTokens: 'unknown',
    outputTokens: 'known',
    costUSD: 'known',
    steered: 'no',
    resolved: 'yes',
    stepLimit: 'yes',
    timeLimit: 'no',
    costLimit: 'yes'
  })
})

const interventions = evaluation.entries.interventions.item.options
const fieldOf = (name: (typeof interventions)[number]) => (name === 'stop-suggested' ? 'stopSuggested' : name)

it.each(interventions)('meldet den Eingriff %s nur als Ja oder Nein, ohne Häufigkeit', (action) => {
  const sink = recordingEvents()
  publishEvaluation(sink, session, {
    runId,
    result: 'completed',
    durationMs: null,
    inputTokens: null,
    outputTokens: null,
    costUSD: null,
    interventions: [action, action],
    limits: []
  })
  expectEvent(sink, name, Object.fromEntries(interventions.map((key) => [fieldOf(key), key === action ? 'yes' : 'no'])))
})

it('lässt keine Werkzeugausgabe als Laufkennung passieren', () => {
  const sink = recordingEvents()
  publishEvaluation(sink, session, {
    runId: 'SYNTHETIC_SECRET',
    result: 'unknown',
    durationMs: null,
    inputTokens: null,
    outputTokens: null,
    costUSD: null,
    interventions: [],
    limits: []
  })
  expectNoEvent(sink, name)
})

it.each([runId, 'SYNTHETIC_SECRET'])('meldet keine fremde oder ungültige Kennung eines Einzellaufs (%s)', (foreign) => {
  const sink = recordingEvents()
  publishEvaluation(
    sink,
    { ...session, id: sid('44589833-9feb-4fa9-9b83-2a7f64ea0214'), origin: { singleTurn: 'review' } },
    {
      runId: foreign,
      result: 'unknown',
      durationMs: null,
      inputTokens: null,
      outputTokens: null,
      costUSD: null,
      interventions: [],
      limits: []
    }
  )
  expectNoEvent(sink, name)
})

it('weist Messwerte und freie Wörter schon im Katalog ab', () => {
  const { payload, example } = coreEventEntry(name)
  for (const field of [
    'durationMs',
    'costUSD',
    'inputTokens',
    'outputTokens',
    'result',
    ...interventions.map(fieldOf),
    'stepLimit'
  ]) {
    for (const value of [0, 123, 'SYNTHETIC_SECRET']) {
      expect(v.is(payload, { ...example, [field]: value })).toBe(false)
    }
  }
})
