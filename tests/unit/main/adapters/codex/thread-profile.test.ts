/**
 * Der Codex-Thread folgt dem Profil (cli-aufrufe/31, Q43): Ein Gespräch öffnet seinen Thread vor dem ersten Turn im
 * Leseprofil; nimmt ein Turn ein Profil mit anderen Thread-Werten, startet der App Server neu und setzt denselben
 * Thread mit Sandbox und Freigaben dieses Profils fort (`thread/resume`). Gleiche Werte binden nicht neu.
 */
import { expect, it } from 'vitest'
import * as v from 'valibot'
import { nativeStart } from '@src/shared/sessions/native-provider'
import { config, open, setup } from './test-server'

const start = (runId: string, profile: string) =>
  v.parse(nativeStart, {
    sessionId: open.sessionId,
    runId,
    prompt: 'Test',
    references: [],
    config: { ...config, profile }
  })
const threadCalls = (sent: Record<string, unknown>[]) =>
  sent.filter((item) => item['method'] === 'thread/start' || item['method'] === 'thread/resume')

it('bindet den Thread beim Wechsel des Profils neu, mit dessen Sandbox; gleiche Werte bleiben gebunden', async () => {
  const { provider, emit, latest, connect } = setup(false, false, true)
  await provider.open(open, emit)
  expect(threadCalls(latest().sent)[0]?.['params']).toMatchObject({ sandbox: 'read-only', approvalPolicy: 'never' })

  expect(await provider.start(start('one', 'workspace'))).toEqual({ value: true })
  expect(connect).toHaveBeenCalledTimes(2)
  expect(threadCalls(latest().sent)).toMatchObject([
    { method: 'thread/resume', params: { threadId: 'thread', sandbox: 'workspace-write', approvalPolicy: 'never' } }
  ])
  expect(latest().sent.some((item) => item['method'] === 'turn/start')).toBe(true)

  latest().send('turn/completed', { threadId: 'thread', turn: { id: 'turn', status: 'completed' } })
  expect(await provider.start(start('two', 'workspace'))).toEqual({ value: true })
  expect(connect).toHaveBeenCalledTimes(2)

  latest().send('turn/completed', { threadId: 'thread', turn: { id: 'turn', status: 'completed' } })
  expect(await provider.start(start('three', 'read-only'))).toEqual({ value: true })
  expect(connect).toHaveBeenCalledTimes(3)
  expect(threadCalls(latest().sent)[0]?.['params']).toMatchObject({ sandbox: 'read-only' })
})

it('bindet für ein Profil, das die Laufzeit nicht anbietet, nicht neu', async () => {
  const { provider, emit, connect } = setup()
  await provider.open(open, emit)
  expect(await provider.start(start('one', 'workspace'))).toEqual({ reason: 'unsupported' })
  expect(connect).toHaveBeenCalledTimes(1)
})

it('bricht ab, wenn der Thread andere Werte zurückmeldet als das Profil', async () => {
  const { provider, emit, runtime } = setup(false, false, true)
  await provider.open(open, emit)
  // Der neue Prozess meldet das Leseprofil zurück, obwohl `workspace` verlangt war.
  runtime.answer = { sandbox: { type: 'readOnly', networkAccess: false } }
  expect(await provider.start(start('one', 'workspace'))).toEqual({ reason: 'invalid-result' })
})
