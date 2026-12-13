import { afterEach, expect, it, vi } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import { createNativeSessions } from '@src/main/sessions'
import { fakeNativeFolders } from '@tests/fakes/native-folders'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { nativeAppData } from '@tests/fakes/native-app-data'

const root = absolutePath('/repo')
afterEach(() => vi.useRealTimers())

async function setup() {
  const data = nativeAppData()
  const provider = fakeNativeProvider('wait')
  const opened = vi.spyOn(provider, 'open')
  const start = vi.spyOn(provider, 'start')
  const registry = createNativeSessions(data, provider, fakeNativeFolders())
  const created = await registry.open(root)
  if ('reason' in created) throw Error(created.reason)
  const { sessionId } = created.value.snapshot
  const item = registry.find(root, sessionId)
  const emit = opened.mock.calls[0]?.[1]
  if ('reason' in item || !emit) throw Error('Session fehlt')
  await item.value.start({
    sessionId,
    commandId: 'one',
    prompt: 'Test',
    references: [],
    options: { profile: 'read-only', effort: null, model: 'm' }
  })
  const snapshot = item.value.snapshot
  if (snapshot.phase !== 'active') throw Error('Lauf fehlt')
  const run = { sessionId, runId: snapshot.runId }
  const changed = vi.fn()
  registry.overview.follow(root, changed)
  const failure = vi.spyOn(data, 'update').mockImplementation(() => {
    throw Error('voll')
  })
  emit({ ...run, kind: 'text-delta', text: 'Antwort', sequence: 3 })
  const complete = () => emit({ ...run, kind: 'completed', sequence: 4 })
  return { data, registry, start, changed, failure, complete, sessionId }
}

it.each([true, false])(
  'meldet den ungesicherten Verlauf und sichert ohne erneuten Auftrag (Timer %s)',
  async (timer) => {
    vi.useFakeTimers()
    const { registry, data, start, changed, failure, complete, sessionId } = await setup()
    if (timer) vi.advanceTimersByTime(250)
    else complete()
    expect(registry.overview.list(root).sessions[0]?.historyUnsaved).toBe(true)
    expect(changed).toHaveBeenCalled()
    if (timer) complete()
    expect(registry.flushHistory(absolutePath('/anders'))).toBe(true)
    expect(registry.flushHistory(root)).toBe(false)
    failure.mockRestore()
    expect(registry.flushHistory(root)).toBe(true)
    expect(registry.overview.list(root).sessions[0]?.historyUnsaved).toBeFalsy()
    registry.dispose()
    const restored = createNativeSessions(data, fakeNativeProvider(), fakeNativeFolders()).find(root, sessionId)
    if ('reason' in restored) throw Error(restored.reason)
    expect(restored.value.snapshot.lastRun?.result.kind).toBe('completed')
    expect(restored.value.entry.conversation.history[0]?.events).toContainEqual(
      expect.objectContaining({ text: 'Antwort' })
    )
    expect(start).toHaveBeenCalledOnce()
  }
)

it('prüft beim Schließen auch eine noch ausstehende Sicherung vor Ablauf der Frist', async () => {
  const { registry } = await setup()
  expect(registry.flushHistory()).toBe(false)
  expect(registry.overview.list(root).sessions[0]?.historyUnsaved).toBe(true)
  registry.dispose()
})
