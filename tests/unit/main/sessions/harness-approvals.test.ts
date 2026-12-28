import { expect, it, vi } from 'vitest'
import { createSessionOwnership } from '@src/main/providers'
import { absolutePath } from '@src/shared/brands'
import { nativeAppData, testSessions } from '@tests/fakes/native-app-data'
import { fakeNativeFolders } from '@tests/fakes/native-folders'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import type { NativeAgentProvider } from '@src/main/ports/native-agent-provider'

it.each([false, true])(
  'ein Neustart erhält die Frage nur bei Bestätigung desselben Laufs (%s)',
  async (stillRunning) => {
    const data = nativeAppData()
    const root = absolutePath('/a')
    const load = (provider: NativeAgentProvider) =>
      testSessions(data, provider, fakeNativeFolders(), undefined, undefined, createSessionOwnership())
    const first = load(fakeNativeProvider('question'))
    const opened = await first.open(root)
    if ('reason' in opened) throw Error(opened.reason)
    const sessionId = opened.value.snapshot.sessionId
    const current = first.find(root, sessionId)
    if ('reason' in current) throw Error(current.reason)
    expect(
      await current.value.start({
        commandId: 'one',
        sessionId,
        prompt: 'Hi',
        references: [],
        options: { profile: 'read-only', model: 'm', effort: null }
      })
    ).toHaveProperty('value')
    expect(current.value.snapshot).toMatchObject({ phase: 'active', pending: [{ requestId: 'q' }] })
    const provider = fakeNativeProvider('wait')
    const start = vi.spyOn(provider, 'start')
    const next = load({
      ...provider,
      recover: async (state) => (stillRunning ? { value: state } : { reason: 'wrong-run' })
    })
    const found = next.find(root, sessionId)
    if ('reason' in found) throw Error(found.reason)
    await vi.waitFor(() =>
      expect(found.value.snapshot).toMatchObject(
        stillRunning ? { phase: 'active', pending: [{ requestId: 'q' }] } : { phase: 'ended' }
      )
    )
    if (!stillRunning)
      expect(found.value.entry.conversation.history.at(-1)?.events.slice(-2)).toMatchObject([
        { kind: 'resolved', decision: 'unknown' },
        { kind: 'connection-lost' }
      ])
    expect(start).not.toHaveBeenCalled()
    next.dispose()
    first.dispose()
  }
)
