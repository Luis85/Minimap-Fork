import { sessionsStart } from '@src/shared/agent-api/operations/manage-sessions'
import { sessionCommands } from '@src/main/agent-api/sessions/commands'
import { expect, it, vi } from 'vitest'
import { createAgentApiGate } from '@src/main/agent-api'
import { turnHandlers } from '@src/main/agent-api/sessions/turns'
import { sessionHandlers } from '@src/main/agent-api/sessions/handlers'
import { preflightHandlers } from '@src/main/agent-api/sessions/preflight'
import { native } from '@src/shared/contract/native'
import * as pre from '@src/shared/agent-api/operations/native-preflight'
import * as turns from '@src/shared/agent-api/operations/native-turns'
import * as reads from '@src/shared/agent-api/operations/read-sessions'
import { routeNative } from '@src/main/ipc/routes/native'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import type { WindowConnection } from '@src/main/ports/connection'
import { sessionReaders } from '@tests/fakes/session-readers'
import { routeHarness } from '@tests/support/route-harness'
import { absolutePath } from '@src/shared/brands'
import { nativeComputer } from '../../remote-control/native-computer'

it.each([1, 1024 * 1024])(
  'liest über das Tor und lädt bei Überlauf neu (Puffer %i Byte)',
  async (streamBufferBytes) => {
    const { a, b, sessions, sources, registry } = nativeComputer({ mode: 'wait' })
    const root = absolutePath('/root')
    const readers = { ...sessionReaders(root), native: () => sessions }
    readers.refresh = async () => {
      throw Error('Claude nicht erreichbar')
    }
    const { forWindow: gate } = createAgentApiGate({
      streamBufferBytes,
      operations: [
        sessionsStart,
        pre.nativeDiscover,
        pre.nativeFolderFiles,
        pre.nativeFolderSkills,
        pre.nativeFolders,
        pre.providersCapabilities,
        pre.providersConnection,
        pre.providersRuntime,
        turns.sessionsAnswer,
        turns.sessionsSend,
        turns.sessionsInterrupt,
        turns.sessionsSteer,
        turns.sessionsTimeline,
        reads.sessionsList,
        reads.sessionsGet,
        reads.sessionsRead,
        reads.sessionsWatch
      ] as const,
      handlers: {
        'sessions.start': sessionCommands(readers)['sessions.start'],
        ...sessionHandlers(readers),
        ...turnHandlers(readers),
        ...preflightHandlers(readers)
      },
      access: { check: vi.fn(), peek: vi.fn(), onChange: () => ({ dispose() {} }) }
    })
    const answer = vi.spyOn(gate, 'answer')
    const subscribe = vi.spyOn(gate, 'subscribe')
    const { scopeOf } = createConnectionScopes(vi.fn())
    const { call, send } = routeHarness<WindowConnection>((router) =>
      routeNative(router, sessions, registry, scopeOf, undefined, undefined, undefined, undefined, {
        ...sources,
        operations: { gate, registry, scopeOf }
      })
    )
    const opened = await call(native.open, 'fake', a)
    if ('reason' in opened) throw Error(opened.reason)
    const { sessionId } = opened.value.snapshot
    readers.register.start({
      handle: sessionId,
      place: { environment: root, cwd: root },
      provider: 'fake',
      kind: 'native',
      holder: 'core',
      origin: { source: 'app' }
    })
    try {
      expect(await call(native.connection, 'fake', a)).toHaveProperty('state', 'ready')
      expect(await call(native.list, undefined, a)).toHaveProperty('value.0.sessionId', sessionId)
      for (const page of [a, b])
        expect(await call(native.snapshot, sessionId, page)).toHaveProperty('value.snapshot.sessionId', sessionId)
      expect(subscribe).toHaveBeenCalledTimes(2)
      await call(native.mail, sessionId, a)
      await call(native.skills, sessionId, a)
      expect(await call(native.snapshot, sessionId, b)).not.toHaveProperty('value.observing', true)
      send(native.unsubscribe, sessionId, a)
      a.send.mockClear()
      expect(await call(native.overview, undefined, b)).toHaveProperty('sessions.0.id', sessionId)
      await vi.waitFor(() => expect(b.send).toHaveBeenCalledWith(native.overviewChanged.channel, expect.anything()))
      b.send.mockClear()
      const draft = {
        sessionId,
        commandId: 'one',
        prompt: 'Test',
        references: [],
        options: { model: 'm', profile: 'read-only' as const, effort: null }
      }
      expect(await call(native.start, draft, b)).toHaveProperty('value')
      if (streamBufferBytes === 1)
        await vi.waitFor(() =>
          expect(b.send).toHaveBeenCalledWith(native.resynced.channel, { sessionId, reload: true })
        )
      else await vi.waitFor(() => expect(b.send).toHaveBeenCalledWith(native.updated.channel, expect.anything()))
      expect(a.send).not.toHaveBeenCalled()
      expect(await call(native.replay, { sessionId, after: 0 }, b)).toHaveProperty('value.events')
      expect(answer.mock.calls.map(([request]) => request.operation)).toEqual([
        'sessions.start',
        'providers.connection',
        'sessions.list',
        'sessions.read',
        'sessions.read',
        'sessions.read',
        'sessions.list',
        'sessions.send'
      ])
    } finally {
      send(native.unsubscribe, sessionId, b)
      sessions.dispose()
    }
  }
)
