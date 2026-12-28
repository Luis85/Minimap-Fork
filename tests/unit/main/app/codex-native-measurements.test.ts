import { expect, it, vi } from 'vitest'
import { storedFile } from '@src/main/adapters/app-data/call-files'
import { jsonNativeHistory } from '@src/main/adapters/app-data/native-history'
import { APP_FILES } from '@src/main/ports/app-data'
import { createSessionEvents } from '@src/main/sessions/session-events'
import { createSessionRegister } from '@src/main/sessions/session-register'
import { memoryAppData } from '@tests/fakes/app-data'
import { nativeAppData } from '@tests/fakes/native-app-data'
import { fakeNativeFolders } from '@tests/fakes/native-folders'
import { testNativeSessions } from '@tests/fakes/native-registry'
import { setup, bound, open, config } from '../adapters/codex/test-server'

it('summiert nur gebundene Codex-Messungen pro Lauf und lässt Lücken im Journal unbekannt', async () => {
  const root = open.cwd
  const { provider, latest } = setup()
  const history = jsonNativeHistory(nativeAppData())
  const book = createSessionRegister(storedFile(memoryAppData().appData, APP_FILES.sessionRegister), { error: vi.fn() })
  const sessions = createSessionEvents({ sessionRegister: book, environments: () => [], sink: undefined })
  const registry = testNativeSessions(history, provider, fakeNativeFolders(), undefined, undefined, undefined, [], {
    sessions,
    sessionRegister: book
  })
  try {
    const opened = await registry.open(root)
    if ('reason' in opened) throw Error(opened.reason)
    const { sessionId } = opened.value.snapshot
    const item = registry.find(root, sessionId)
    if ('reason' in item) throw Error(item.reason)
    const start = async (commandId: string) => {
      const reply = await item.value.start({
        commandId,
        sessionId,
        prompt: 'Bitte prüfen',
        references: [],
        options: { profile: 'read-only', effort: 'low', model: config.model }
      })
      expect(reply).toHaveProperty('value')
    }
    const report = (last: object, target = bound) =>
      latest().send('thread/tokenUsage/updated', {
        ...target,
        tokenUsage: { last, total: { inputTokens: 1234, outputTokens: 5678 }, modelContextWindow: 2048 }
      })
    const finish = (status: string) =>
      latest().send('turn/completed', { threadId: bound.threadId, turn: { id: bound.turnId, status } })
    const zero = { inputTokens: 0, outputTokens: 0 }
    const first = { inputTokens: 4, outputTokens: 0, totalTokens: 4 }
    await start('eins')
    report(first, { ...bound, threadId: 'fremd' })
    report(first, { ...bound, turnId: 'fremd' })
    report(first)
    report({ inputTokens: 3, outputTokens: 0 })
    finish('completed')
    await start('zwei')
    report(zero)
    finish('interrupted')
    await start('drei')
    report(first)
    report({ totalTokens: 5 })
    report(first)
    finish('completed')
    await start('vier')
    report(first)
    latest().end()
    await vi.waitFor(() => expect(book.evaluations(book.get(sessionId)!)).toHaveLength(4))
    const saved = history.load()
    if ('reason' in saved) throw Error(saved.reason)
    expect(
      saved.value[0]!.conversation.history.flatMap((turn) => turn.events.filter((event) => event.kind === 'usage'))
    ).toMatchObject([{ inputTokens: 7, outputTokens: 0 }, zero])
    book.shutdown()
    expect(book.evaluations(book.get(sessionId)!)).toMatchObject([
      { inputTokens: 7, outputTokens: 0, costUSD: null, result: 'completed' },
      { ...zero, costUSD: null, result: 'interrupted' },
      { inputTokens: null, outputTokens: null, costUSD: null, result: 'completed' },
      { inputTokens: 4, outputTokens: 0, costUSD: null, result: 'unknown' }
    ])
  } finally {
    registry.dispose()
    provider.dispose()
    book.dispose()
  }
})
