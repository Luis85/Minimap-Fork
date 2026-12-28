/** Die Aufzeichnung der Leistung durch das Tor (remote-control/361): Stufen, Gründe, und nichts aus dem Projekt. */
import * as v from 'valibot'
import { describe, expect, it, vi } from 'vitest'
import { createAccessRegister, createAgentApiGate } from '@src/main/agent-api'
import { recordingHandlers } from '@src/main/agent-api/core/recording-handlers'
import { callerScope, type OperationHandler } from '@src/main/agent-api/gate'
import { createMainThreadWatch } from '@src/main/diagnostics/main-thread'
import type { GrantLevel } from '@src/shared/agent-api/access'
import { clientIdSchema, type HeldCaller } from '@src/shared/agent-api/caller'
import { defineOperation } from '@src/shared/agent-api/define-operation'
import {
  coreRecording,
  coreStartRecording,
  coreStopRecording
} from '@src/shared/agent-api/operations/record-performance'
import { absolutePath } from '@src/shared/brands'
import { windowlessCore } from '@tests/fakes/core-status'
import { recordingEvents } from '@tests/fakes/event-sink'

const PROJECT = absolutePath('/geheimes-projekt')
const clientId = v.parse(clientIdSchema, 'codex-1')
const caller: HeldCaller = { kind: 'external', client: clientId, connection: 'cli', environment: PROJECT }

/** Eine Operation, die mit dem scheitert, was sie bekam. */
const fail = defineOperation({
  id: 'test.fail',
  useCase: 'test',
  access: 'see',
  effect: 'read',
  needsApp: true,
  input: v.object({ prompt: v.string() }),
  output: v.object({}),
  reasons: {},
  description: 'Fails.'
})

function setup(level: GrantLevel) {
  const watch = createMainThreadWatch({ warn: vi.fn() })
  const access = createAccessRegister({
    now: () => 1_000,
    timer: () => ({ dispose: () => {} }),
    events: recordingEvents(),
    platform: 'posix',
    preGranted: () => ({ [PROJECT]: { [`client:${clientId}`]: level } })
  })
  const failing: OperationHandler<typeof fail> = {
    scope: callerScope,
    async run({ input }) {
      throw Error(input.prompt)
    }
  }
  const gate = createAgentApiGate({
    operations: [coreStartRecording, coreStopRecording, coreRecording, fail] as const,
    handlers: {
      ...recordingHandlers({ core: { ...windowlessCore(), recording: watch.recording } }),
      'test.fail': failing
    },
    access,
    during: watch.during
  })
  return (operation: string, input: unknown = {}) => gate.answer({ operation, caller, input })
}

describe('Aufzeichnung über die Agenten-API (remote-control/361)', () => {
  it('startet, liest und beendet mit der Stufe Steuern und sagt, was gerade nicht geht', async () => {
    const ask = setup('control')
    expect(await ask('core.recording')).toMatchObject({ reason: 'no-recording' })
    expect(await ask('core.stop-recording')).toMatchObject({ reason: 'no-recording' })
    expect(await ask('core.start-recording')).toMatchObject({ ok: true, value: { limitMs: 600_000 } })
    expect(await ask('core.start-recording', { minutes: 2 })).toMatchObject({ reason: 'already-recording' })
    expect(await ask('core.recording')).toMatchObject({ ok: true, value: { state: 'recording' } })
    expect(await ask('core.stop-recording')).toMatchObject({ ok: true, value: { state: 'ended' } })
    expect(await ask('core.recording')).toMatchObject({ ok: true, value: { state: 'ended' } })
  })

  it('lässt mit der Stufe Sehen nur lesen', async () => {
    const ask = setup('see')
    expect(await ask('core.start-recording')).not.toHaveProperty('ok')
    expect(await ask('core.stop-recording')).not.toHaveProperty('ok')
    expect(await ask('core.recording')).toMatchObject({ reason: 'no-recording' })
  })

  it.each([0, 11, 1.5])('nimmt %s Minuten nicht an', async (minutes) => {
    expect(await setup('control')('core.start-recording', { minutes })).toMatchObject({ reason: 'invalid-input' })
  })

  it('zählt einen Fehler, ohne Eingabe, Fehlertext oder Projekt zu nennen', async () => {
    const ask = setup('control')
    await ask('core.start-recording')
    await ask('test.fail', { prompt: 'streng vertraulich' })
    const answer = await ask('core.stop-recording')
    expect(answer).toMatchObject({
      value: {
        operations: expect.arrayContaining([expect.objectContaining({ name: 'test.fail', count: 1, errors: 1 })])
      }
    })
    expect(JSON.stringify(answer)).not.toMatch(/vertraulich|geheimes/)
  })
})
