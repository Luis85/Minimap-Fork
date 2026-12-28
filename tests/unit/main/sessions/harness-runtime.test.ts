import { nativeSnapshot } from '@src/shared/sessions/native-session'
import { accountId } from '@src/shared/sessions/native-values'
import { expect, it, vi } from 'vitest'
import { parse } from 'valibot'
import { nativeStart } from '@src/shared/sessions/native-provider'
import { harnessRuntime } from '@src/main/sessions/harness-runtime'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { sid } from '@tests/fakes/session-id'
import { absolutePath } from '@src/shared/brands'

it.each(['claude', 'codex', 'ollama'])(
  'führt einen Turn von %s unverändert aus und unterbricht ihn an der Zeitgrenze',
  async (name) => {
    vi.useFakeTimers()
    const provider = fakeNativeProvider('wait', name)
    const lost = vi.fn()
    const runtime = harnessRuntime(provider, lost, 500)
    const sessionId = sid('11111111-1111-4111-8111-111111111111')
    const cwd = absolutePath('/repo')
    const input = parse(nativeStart, {
      sessionId,
      runId: '22222222-2222-4222-8222-222222222222',
      prompt: 'Frage',
      references: [],
      config: { profile: 'read-only', effort: null, model: 'm', cwd }
    })
    const events: string[] = []
    const interrupt = vi.spyOn(provider, 'interrupt')
    try {
      const opened = await provider.open({ sessionId, cwd, accountId: parse(accountId, 'local') }, (event) =>
        events.push(event.kind)
      )
      if ('reason' in opened) throw Error(opened.reason)
      expect(await runtime.start(input)).toEqual({ value: true })
      expect(await runtime.start(input)).toEqual({ reason: 'busy' })
      await vi.advanceTimersByTimeAsync(499)
      expect(interrupt).not.toHaveBeenCalled()
      await vi.advanceTimersByTimeAsync(1)
      expect(interrupt).toHaveBeenCalledExactlyOnceWith({ sessionId, runId: input.runId })
      expect(events).toEqual(['started', 'text-delta', 'interrupted'])
      runtime.changed(opened.value)
      await vi.advanceTimersByTimeAsync(3000)
      expect(lost).not.toHaveBeenCalled()
    } finally {
      runtime.dispose()
      vi.useRealTimers()
    }
  }
)

it.each([undefined, 1000, 400])(
  'rechnet vor dem Neustart verstrichene Zeit gegen die wirksame Grenze (%s)',
  async (limit) => {
    const snapshot = parse(nativeSnapshot, {
      sessionId: '11111111-1111-4111-8111-111111111111',
      runId: '22222222-2222-4222-8222-222222222222',
      phase: 'active',
      providerId: 'claude',
      accountId: 'local',
      threadId: 'thread',
      config: { profile: 'read-only', effort: null, model: 'm', cwd: '/repo' },
      sequence: 1,
      lastRun: null,
      pending: []
    })
    if (snapshot.phase !== 'active') throw Error('Lauf fehlt')
    vi.useFakeTimers()
    const provider = fakeNativeProvider('wait', 'claude')
    const interrupt = vi.spyOn(provider, 'interrupt')
    const runtime = harnessRuntime(provider, vi.fn(), 500)
    try {
      runtime.resume(snapshot, limit, Date.now() - 300)
      await vi.advanceTimersByTimeAsync(limit === 400 ? 99 : 199)
      expect(interrupt).not.toHaveBeenCalled()
      await vi.advanceTimersByTimeAsync(1)
      expect(interrupt).toHaveBeenCalledExactlyOnceWith({ sessionId: snapshot.sessionId, runId: snapshot.runId })
    } finally {
      runtime.dispose()
      vi.useRealTimers()
    }
  }
)
