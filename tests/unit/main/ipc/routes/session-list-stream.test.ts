import { expect, it, vi } from 'vitest'
import { sessions } from '@src/shared/contract/sessions'
import { sessionsList, sessionsWatch, sessionsGet, sessionsRead } from '@src/shared/agent-api/operations/read-sessions'
import { createAgentApiGate } from '@src/main/agent-api'
import { sessionHandlers, type SessionReaders } from '@src/main/agent-api/sessions/handlers'
import { routeSessions, type SessionsDependencies } from '@src/main/ipc/routes/sessions'
import { sessionListDelivery } from '@src/main/sessions/session-list-delivery'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import type { WindowConnection } from '@src/main/ports/connection'
import { sessionReaders } from '@tests/fakes/session-readers'
import { fakePage } from '@tests/fakes/connection'
import { routeHarness } from '@tests/support/route-harness'
import { sid } from '@tests/fakes/session-id'
import { collectTimings } from '@src/shared/util/timing'
import { U } from '@tests/support/agent-api-example'

it('liest Übersicht und Liste am Tor und beendet beim Neuladen den Listenstrom', async () => {
  const page = { ...fakePage(1), isClosed: () => false, send: vi.fn() }
  const registry = { environmentOf: () => ({ name: 'Test', path: U }) }
  const scopes = createConnectionScopes(vi.fn())
  const { onList, reportList } = sessionListDelivery()
  const dispose = vi.fn()
  const follow: typeof onList = (path, notify) => {
    const watch = onList(path, notify)
    return {
      dispose() {
        watch.dispose()
        dispose()
      }
    }
  }
  const list = vi.fn(async () => ({ revision: 1, sessions: [] }))
  const history = vi.fn<SessionReaders['history']>(sessionReaders(U).history)
  const log = { error: vi.fn() }
  const { forWindow: gate } = createAgentApiGate({
    operations: [sessionsList, sessionsWatch, sessionsRead, sessionsGet] as const,
    handlers: sessionHandlers({
      ...sessionReaders(U),
      list,
      history,
      onList: follow,
      overviews: async () => ({ [U]: { count: 4 } })
    }),
    access: { check: vi.fn(), peek: vi.fn(), onChange: () => ({ dispose() {} }) }
  })
  const dependencies = {
    log,
    list: {},
    registry,
    scopes,
    operations: { registry, gate, scopeOf: scopes.scopeOf }
  } as unknown as SessionsDependencies
  const { call } = routeHarness<WindowConnection>((router) => routeSessions(router, dependencies))
  expect(await call(sessions.overviews, undefined, page)).toEqual({ [U]: { count: 4 } })
  const timed: string[] = []
  collectTimings(({ operation }) => void timed.push(operation))
  expect(await call(sessions.list, undefined, page)).toEqual({ revision: 1, sessions: [] })
  expect(await call(sessions.history, sid('s1'), page)).toEqual([{ kind: 'message', role: 'user', text: 'Hallo' }])
  // Die Diagnoseaufzeichnung misst auch den Weg durch das Tor.
  collectTimings(undefined)
  expect(timed).toEqual(expect.arrayContaining(['sessions:list', 'sessions:history']))
  history.mockResolvedValueOnce([])
  expect(await call(sessions.history, sid('s1'), page)).toEqual([])
  await expect(call(sessions.history, sid('fremd'), page)).rejects.toThrow()
  await vi.waitFor(() =>
    expect(page.send).toHaveBeenCalledWith(sessions.changed.channel, { revision: 1, sessions: [] })
  )
  reportList(page, U, { revision: 2, sessions: [] })
  await vi.waitFor(() =>
    expect(page.send).toHaveBeenCalledWith(sessions.changed.channel, { revision: 2, sessions: [] })
  )
  list.mockRejectedValueOnce(Error('offline'))
  expect(await call(sessions.list, undefined, page)).toHaveProperty('unavailable', true)
  expect(log.error).toHaveBeenCalledWith('sessions:list', expect.any(Error))
  scopes.endScopeOf(page, 'reload')
  await vi.waitFor(() => expect(dispose).toHaveBeenCalledOnce())
})
