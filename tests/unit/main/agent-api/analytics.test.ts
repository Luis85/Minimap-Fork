/** Zugriff, Umgebung und Seiten der Werkzeuganalyse am Tor. */
import { expect, it, vi } from 'vitest'
import { createAccessRegister, createAgentApiGate, minimapMcpServer } from '@src/main/agent-api'
import { analyticsHandlers } from '@src/main/agent-api/analytics'
import { analyticsRead, type AnalyticsRead, type AnalyticsPage } from '@src/shared/agent-api/operations/analytics'
import { holderOf } from '@src/shared/agent-api/caller'
import { recordingEvents } from '@tests/fakes/event-sink'
import { codex, ownAgent, U } from '@tests/support/agent-api-example'

const snapshot = 'a'.repeat(64)
const page: AnalyticsPage = {
  section: 'daily',
  offset: 0,
  total: 0,
  snapshot,
  timeZone: 'UTC',
  today: '2027-01-02',
  rows: []
}

function setup(read?: AnalyticsRead) {
  const access = createAccessRegister({
    now: () => 1000,
    timer: () => ({ dispose() {} }),
    events: recordingEvents(),
    platform: 'posix',
    preGranted: () => ({})
  })
  const gate = createAgentApiGate({
    operations: [analyticsRead] as const,
    handlers: { 'analytics.read': analyticsHandlers(read ? { analyticsRead: read } : {})['analytics.read'] },
    access
  })
  const ask = (input: unknown) => gate.answer({ caller: codex, operation: analyticsRead.id, input })
  return { access, gate, ask }
}

it.each([codex, ownAgent])('verlangt für $kind Sehen und nutzt nur den Ordner des Aufrufers', async (caller) => {
  const read = vi.fn<AnalyticsRead>(async () => ({ ok: true, value: page }))
  const { access, gate } = setup(read)
  const request = { caller, operation: analyticsRead.id, input: { section: 'daily' } }
  access.grant(holderOf(caller), U, 'view')
  expect(await gate.answer(request)).toMatchObject({ reason: 'access-pending' })
  expect(read).not.toHaveBeenCalled()
  access.grant(holderOf(caller), U, 'see')
  expect(await gate.answer({ ...request, input: { section: 'daily', environment: '/fremd' } })).toMatchObject({
    reason: 'invalid-input'
  })
  expect(read).not.toHaveBeenCalled()
  expect(await gate.answer(request)).toMatchObject({ ok: true, value: page })
  expect(read).toHaveBeenCalledWith(U, request.input)
})

it('lehnt Folgeseiten ohne passenden Stand ab und liefert keine andere Rubrik', async () => {
  const read = vi.fn<AnalyticsRead>(async () => ({ ok: true, value: { ...page, offset: 50, total: 51 } }))
  const { access, ask } = setup(read)
  access.grant(holderOf(codex), U, 'see')
  const input = { section: 'daily', offset: 50 }
  expect(await ask(input)).toMatchObject({ reason: 'stale-snapshot' })
  expect(read).not.toHaveBeenCalled()
  expect(await ask({ ...input, snapshot: 'b'.repeat(64) })).toMatchObject({ reason: 'stale-snapshot' })
  expect(await ask({ ...input, snapshot })).toMatchObject({ ok: true, value: { offset: 50 } })
  expect(await ask({ section: 'sessions', offset: 50, snapshot })).toMatchObject({ reason: 'operation-failed' })
})

it('gibt über call-operation weder gesperrte Vorschauen noch Daten eines fehlenden Dienstes aus', async () => {
  const { gate, access } = setup(async () => ({ reason: 'previews-not-shared' }))
  access.grant(holderOf(codex), U, 'see')
  const server = minimapMcpServer({ gate, callerOf: () => codex })
  const reply = await server.call({
    client: { session: 'a', server: 'minimap', name: undefined, version: undefined },
    folder: U,
    tool: 'call-operation',
    arguments: { operation: analyticsRead.id, input: { section: 'previews' } },
    signal: new AbortController().signal
  })
  expect(reply.structured).toMatchObject({ ok: false, reason: 'previews-not-shared' })
  const missing = setup()
  missing.access.grant(holderOf(codex), U, 'see')
  expect(await missing.ask({ section: 'daily' })).toMatchObject({ reason: 'analytics-unavailable' })
})
