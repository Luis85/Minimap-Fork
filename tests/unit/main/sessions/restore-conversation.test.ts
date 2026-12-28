import { expect, it, vi } from 'vitest'
import { storedFile } from '@src/main/adapters/app-data/call-files'
import { APP_FILES } from '@src/main/ports/app-data'
import { createSessionOwnership } from '@src/main/providers'
import { createSessionEvents } from '@src/main/sessions/session-events'
import { createSessionRegister } from '@src/main/sessions/session-register'
import { absolutePath } from '@src/shared/brands'
import { nativeAppData, testSessions } from '@tests/fakes/native-app-data'
import { fakeNativeFolders } from '@tests/fakes/native-folders'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'

const root = absolutePath('/projekt')
function open(data = nativeAppData(), provider = fakeNativeProvider('wait')) {
  const file = storedFile(data, APP_FILES.sessionRegister)
  const book = createSessionRegister(file, { error: vi.fn() })
  const sessions = createSessionEvents({ sessionRegister: book, sink: undefined, environments: () => [] })
  const registry = testSessions(
    data,
    provider,
    fakeNativeFolders(),
    undefined,
    undefined,
    createSessionOwnership(book),
    [],
    {
      sessions,
      sessionRegister: book
    }
  )
  async function begin() {
    const reply = await registry.open(root)
    if ('reason' in reply) throw new Error(reply.reason)
    const { sessionId } = reply.value.snapshot
    const found = registry.find(root, sessionId)
    if ('reason' in found) throw new Error(found.reason)
    const item = found.value
    await item.start({
      sessionId,
      commandId: 'auftrag',
      prompt: 'Test',
      references: [],
      options: { profile: 'read-only', effort: null, model: 'm' }
    })
    return { item, sessionId }
  }
  function journal() {
    book.shutdown()
    const saved = file.read()
    return saved.ok && saved.value?.['runJournal']
  }
  function dispose() {
    registry.dispose()
    book.dispose()
  }
  return { data, provider, registry, book, begin, journal, dispose }
}

it('wertet den beim Neustart erkannten Verlust mit der letzten Messung genau einmal aus', async () => {
  const first = open()
  const { item, sessionId } = await first.begin()
  const active = item.snapshot
  if (active.phase !== 'active') throw new Error('Lauf fehlt')
  const { runId } = active
  first.provider.report(sessionId, { kind: 'usage', runId, inputTokens: 0, outputTokens: 5 })
  first.dispose()

  const next = open(first.data)
  const evaluate = vi.spyOn(next.book, 'evaluate')
  expect(next.registry.list(root)).toMatchObject({ value: [{ phase: 'ended' }] })
  next.registry.list(root)
  expect(evaluate).toHaveBeenCalledOnce()
  expect(next.journal()).toEqual({
    [root]: {
      [runId]: {
        sessionId,
        runId,
        result: 'unknown',
        inputTokens: 0,
        outputTokens: 5,
        costUSD: null,
        durationMs: null,
        interventions: [],
        limits: []
      }
    }
  })
  next.dispose()
})

it('lässt einen offenen Lauf mit wiederherstellbarer Frage beim Anbieter', async () => {
  const first = open(nativeAppData(), fakeNativeProvider('question'))
  await first.begin()
  first.dispose()
  const provider = fakeNativeProvider('question')
  provider.recover = vi.fn<NonNullable<typeof provider.recover>>(async (snapshot) => ({ value: snapshot }))
  const next = open(first.data, provider)
  const evaluate = vi.spyOn(next.book, 'evaluate')
  expect(next.registry.list(root)).toMatchObject({ value: [{ phase: 'active' }] })
  await vi.waitFor(() => expect(provider.recover).toHaveBeenCalledOnce())
  expect(evaluate).not.toHaveBeenCalled()
  next.dispose()
})

it('behält bestätigte Auswertungen und entfernt nur den erfolgreich gelöschten Chat', async () => {
  const first = open(nativeAppData(), fakeNativeProvider('complete'))
  const a = await first.begin()
  const b = await first.begin()
  await a.item.close()
  await b.item.close()
  const firstRun = a.item.snapshot.lastRun!.runId
  const secondRun = b.item.snapshot.lastRun!.runId
  const before = first.journal()
  expect(before).toMatchObject({
    [root]: {
      [firstRun]: { sessionId: a.sessionId, runId: firstRun, result: 'completed' },
      [secondRun]: { sessionId: b.sessionId, runId: secondRun, result: 'completed' }
    }
  })
  first.dispose()

  const next = open(first.data)
  const evaluate = vi.spyOn(next.book, 'evaluate')
  next.registry.list(root)
  expect(evaluate).not.toHaveBeenCalled()
  vi.spyOn(next.data, 'update').mockReturnValueOnce({ ok: false, reason: 'io' })
  expect(next.registry.deleteHistory(root, a.sessionId)).toEqual({ reason: 'storage' })
  expect(next.journal()).toEqual(before)
  expect(next.registry.deleteHistory(root, a.sessionId)).toEqual({ value: true })
  expect(next.journal()).toEqual({
    [root]: { [secondRun]: expect.objectContaining({ sessionId: b.sessionId, runId: secondRun, result: 'completed' }) }
  })
  next.dispose()
})
