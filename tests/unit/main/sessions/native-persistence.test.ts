/** Nach einem gescheiterten Schreiben sichert Minimap von selbst noch einmal (remote-control/375). */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { NativeReply } from '@src/main/ports/native-agent-provider'
import type { NativeEntry } from '@src/main/ports/native-history'
import { nativeCheckpoints } from '@src/main/sessions/native-persistence'
import { chat } from '../adapters/app-data/native-history.testutil'

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())
const REFUSED = { reason: 'storage' } as const

/** `kept` hält je Chat, was zuletzt geschrieben wurde; `refuse` nennt die Chats, die sich nicht schreiben lassen. */
function setup() {
  const refuse = new Set<NativeEntry>()
  const kept = new Map<NativeEntry, NativeEntry>()
  const write = vi.fn((entry: NativeEntry): NativeReply<true> => {
    if (refuse.has(entry)) return REFUSED
    kept.set(entry, structuredClone(entry))
    return { value: true }
  })
  return { refuse, kept, write, points: nativeCheckpoints(write, vi.fn()) }
}

it('steht nach dem Zurücknehmen einer abgelehnten Erlaubnis nichts mehr davon da, ohne dass jemand sichert', () => {
  const { refuse, kept, points } = setup()
  const entry = chat(0, 1)
  refuse.add(entry)
  entry.allowsAll = true
  expect(points.save(entry)).toEqual(REFUSED)
  delete entry.allowsAll
  refuse.clear()
  vi.advanceTimersByTime(250)
  expect(kept.get(entry)).toEqual(entry)
})

it('versucht es mit wachsendem Abstand, hält dabei keinen anderen Chat auf und hört auf, wenn es gelingt', () => {
  const { refuse, write, points } = setup()
  const [stuck, other] = [chat(0, 1), chat(1, 1)]
  refuse.add(stuck)
  points.save(stuck)
  vi.advanceTimersByTime(60_000)
  // 0, 250, 750, 1750, 3750, 7750, 15750, 31750 ms
  expect(write).toHaveBeenCalledTimes(8)
  points.save(other, { later: true })
  write.mockClear()
  vi.advanceTimersByTime(250)
  expect(write).toHaveBeenCalledWith(other)
  refuse.clear()
  vi.advanceTimersByTime(60_000)
  write.mockClear()
  vi.advanceTimersByTime(600_000)
  expect(write).not.toHaveBeenCalled()
})

it('schreibt einen Chat nicht mehr, der inzwischen weg ist', () => {
  const { refuse, write, points } = setup()
  const entry = chat(0, 1)
  refuse.add(entry)
  points.save(entry)
  points.discard(entry)
  write.mockClear()
  vi.advanceTimersByTime(60_000)
  expect(write).not.toHaveBeenCalled()
})

it('schreibt am Ende noch einmal und lässt danach keine Uhr laufen, auch wenn es scheitert', () => {
  const { refuse, kept, write, points } = setup()
  const [stuck, late] = [chat(0, 1), chat(1, 1)]
  refuse.add(stuck)
  points.save(stuck)
  points.save(late, { later: true })
  points.dispose()
  expect(kept.has(late)).toBe(true)
  expect(vi.getTimerCount()).toBe(0)
  write.mockClear()
  vi.advanceTimersByTime(120_000)
  expect(write).not.toHaveBeenCalled()
})
