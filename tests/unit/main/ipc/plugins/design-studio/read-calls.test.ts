/** Prüftab am Tor (design-studio/30): nur das gewählte Fenster, bis seine Verbindung endet. */
import { expect, it, vi, onTestFinished } from 'vitest'
import { holderOf } from '@src/shared/agent-api/caller'
import { recordingEvents } from '@tests/fakes/event-sink'
import { createAccessRegister, createAgentApiGate } from '@src/main/agent-api'
import { jsonStudio } from '@src/main/adapters/app-data/studio-profile'
import { routeStudioCheck } from '@src/main/ipc/plugins/design-studio/studio-check'
import type { WindowConnection } from '@src/main/ports/connection'
import { absolutePath } from '@src/shared/brands'
import { studioCheck } from '@src/shared/contract/studio-check'
import { studioCallOperations } from '@src/shared/plugins/design-studio/operations'
import type { CheckTabState } from '@src/shared/studio/check-tab'
import { memoryAppData } from '@tests/fakes/app-data'
import { memoryFiles } from '@tests/fakes/memory-files'
import { testStudioCalls } from '@tests/fakes/studio-calls'
import { fakeViewWindows } from '@tests/fakes/views'
import { U, codex } from '@tests/support/agent-api-example'
import { routeHarness } from '@tests/support/route-harness'

const active: CheckTabState = { state: 'active', session: 'auftrag', scope: 'observe', tabId: 'c1', expiresAt: 500 }

function setup(granted = true) {
  const { views, scopes, open, environmentOf } = fakeViewWindows()
  const first = open(1, U, { focused: true })
  const second = open(2, U)
  const foreign = open(3, absolutePath('/anders'))
  const pages = [first, second, foreign]
  for (const page of pages) views.changed(page, { subject: { kind: 'page', page: 'archive' }, included: true })
  const dispose = vi.fn()
  const onChange = vi.fn((_page: Pick<WindowConnection, 'pageId'>, _send: (value: CheckTabState | null) => void) => ({
    dispose
  }))
  const state = vi.fn(({ pageId }: Pick<WindowConnection, 'pageId'>) => (pageId === second.pageId ? active : null))
  const handlers = testStudioCalls(
    {
      files: memoryFiles({}),
      studioProfile: jsonStudio(memoryAppData().appData),
      sessionsOf: async () => [],
      scopeOf: scopes.scopeOf
    },
    {
      registry: { environmentPages: () => pages.map((page) => ({ page, environment: environmentOf(page)! })) },
      views,
      studioTool: { resultWay: () => ({ kind: 'tool' }), checks: { state, onChange } }
    }
  )
  const access = createAccessRegister({
    now: () => 1_000,
    timer: () => ({ dispose() {} }),
    events: recordingEvents(),
    platform: 'posix',
    preGranted: () => ({})
  })
  if (granted) access.grant(holderOf(codex), U, 'view')
  const gate = createAgentApiGate({ operations: studioCallOperations, handlers, access })
  const stop = new AbortController()
  onTestFinished(() => {
    stop.abort()
    scopes.dispose()
  })
  const subscribe = (window?: string) =>
    gate.subscribe({
      operation: 'design-studio.check',
      caller: codex,
      input: window ? { window } : {},
      signal: stop.signal
    })
  const harness = routeHarness<WindowConnection>((router) =>
    routeStudioCheck(router, () => ({ state, approve: vi.fn(), revoke: vi.fn() }), {
      gate: gate.forWindow,
      registry: { environmentOf },
      scopeOf: scopes.scopeOf
    })
  )
  return { first, second, foreign, subscribe, onChange, dispose, harness, scopes, state }
}

it('nimmt im Fenster den Absender und meldet das einmalige Lesen sofort ab', async () => {
  const { second, harness, dispose, onChange } = setup()
  expect(await harness.call(studioCheck.show, undefined, second)).toEqual(active)
  expect(onChange).toHaveBeenCalledWith(second, expect.any(Function))
  expect(dispose).toHaveBeenCalledOnce()
})

it('bleibt beim gewählten Fenster und endet beim Neuladen', async () => {
  const { first, foreign, subscribe, onChange, dispose, scopes } = setup()
  expect(await subscribe(foreign.id)).toMatchObject({ reason: 'outside-scope' })
  expect(await subscribe('window-99')).toMatchObject({ reason: 'no-window' })
  const result = await subscribe()
  if ('reason' in result) throw new Error(result.reason)
  const cursor = result[Symbol.asyncIterator]()
  expect((await cursor.next()).value).toMatchObject({ snapshot: null })
  expect(onChange).toHaveBeenCalledWith(first, expect.any(Function))
  const send = onChange.mock.calls[0]![1]
  send({ ...active, session: 'token=probe' })
  const next = (await cursor.next()).value
  expect(next).toMatchObject({ change: { tabId: 'c1', state: 'active' } })
  expect(JSON.stringify(next)).not.toContain('probe')
  scopes.scopeOf(first).reload()
  await cursor.next()
  expect(dispose).toHaveBeenCalledOnce()
})

it('liest und beobachtet ohne Ansicht auch eine bestehende Prüftab-Freigabe nicht', async () => {
  const { second, subscribe, state, onChange } = setup(false)
  expect(await subscribe(second.id)).toMatchObject({ reason: 'access-pending' })
  expect(state).not.toHaveBeenCalled()
  expect(onChange).not.toHaveBeenCalled()
})
