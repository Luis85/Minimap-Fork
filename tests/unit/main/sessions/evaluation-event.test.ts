import * as v from 'valibot'
import { expect, it } from 'vitest'
import { publishEvaluation } from '@src/main/sessions/session-events'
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
  for (const field of ['durationMs', 'costUSD', 'inputTokens', 'outputTokens', 'result', 'steered', 'stepLimit']) {
    for (const value of [0, 123, 'SYNTHETIC_SECRET']) {
      expect(v.is(payload, { ...example, [field]: value })).toBe(false)
    }
  }
})
