import { it, expect } from 'vitest'
import { parse } from 'valibot'
import { nativeMessage } from '@src/shared/sessions/native-provider'
import { nativeHistoryEntry } from '@src/main/ports/native-history'
import { readTurns } from '@src/main/ipc/plugins/harness-details/turns'
import { retainTimings } from '@src/main/sessions/native-store'
const sessionId = 'b26ed63f-8ae6-4daa-9320-9e234eacb754'
function entry(id: string, count: number) {
  return parse(nativeHistoryEntry, {
    kind: 'native',
    cwd: '/tmp',
    environment: '/tmp',
    conversation: {
      snapshot: {
        sessionId: id,
        phase: 'free',
        providerId: 'test',
        accountId: 'user',
        threadId: 'thread',
        sequence: 0,
        lastRun: null
      },
      history: Array.from({ length: count }, (_, i) => ({
        commandId: String(i),
        prompt: 'Text ' + i,
        promptPrefix: 'Plan',
        events: [],
        ...(i && { submittedAt: i })
      }))
    }
  })
}
it('lädt nur den angeforderten Zug, auch bei gleicher Befehlskennung in anderen Sessions', () => {
  const a = entry(sessionId, 102)
  a.conversation.history.at(-1)!.references = parse(nativeMessage.references, [
    { kind: 'lines', entry: 'code.ts', from: 2, to: 5 },
    { kind: 'file', entry: 'README.md' },
    { kind: 'quote', text: 'privat' }
  ])
  const b = entry('b26ed63f-8ae6-4daa-9320-9e234eacb755', 2)
  const result = readTurns([a, b], {})
  expect(result.rows).toHaveLength(100)
  expect(result.more).toBe(true)
  expect(result.detail).toMatchObject({ prompt: 'Text 101', prefix: 'Plan' })
  expect(result.detail?.references).toEqual(['code.ts · 2–5', 'README.md', 'quote'])
  expect(result.rows[0]).not.toHaveProperty('prompt')
  expect(readTurns([a], { rowsOnly: true })).toMatchObject({ detail: null, more: true })
  const first = readTurns([a, b], { session: sessionId, through: 2 })
  expect(first.rows.map((row) => row.ordinal)).toEqual([2, 1])
  expect(first.more).toBe(false)
  expect(readTurns([a], { session: sessionId, through: 2, key: first.rows[1]!.key }).detail?.prompt).toBe('Text 0')
  const key = result.rows[2]!.key
  expect(readTurns([a], { key }).detail?.ordinal).toBe(100)
  expect(readTurns([b], { key }).detail).toBeNull()
  expect(readTurns([a, b], { session: b.conversation.snapshot.sessionId }).rows.at(-1)?.at).toBeNull()
  b.archived = true
  expect(readTurns([b], {}).rows).toHaveLength(0)
})
it('behält ausdrücklich gespeicherte Messungen auch nach Neustart und Ausschalten', () => {
  const a = entry(sessionId, 101)
  a.conversation.history[0]!.observed = { '1': 123 }
  const copy = () => parse(nativeHistoryEntry, JSON.parse(JSON.stringify(a)))
  const limited = retainTimings(copy(), false)
  expect(limited.conversation.history[0]!.observed).toBeUndefined()
  expect(limited.conversation.history[0]!.prompt).toBe('Text 0')
  retainTimings(a, true)
  const again = retainTimings(copy(), false)
  expect(again.conversation.history[0]!.observed).toEqual({ '1': 123 })
})
