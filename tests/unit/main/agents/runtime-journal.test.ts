/**
 * Das Journal lässt sich einen Moment lang nicht schreiben oder lesen, unter Windows etwa wegen eines Virenscanners
 * (AGENT-11): Die Laufzeit hält, was geschah, im Speicher und schreibt es nach. Nichts beginnt ohne geschriebenen
 * Beginn, und nur ein unlesbares Journal legt den Agenten still.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { FileReason } from '@src/main/ports/environment-files'
import { memoryFiles } from '@tests/fakes/memory-files'
import { agentBench, answer, ROOT } from './runtime-bench.testutil'

const settle = () => vi.advanceTimersByTimeAsync(0)
const MINUTE = 60_000

/** Dateien, deren Journal sich nicht schreiben oder lesen lässt, solange `state` einen Grund nennt. */
function flakyFiles(content: Record<string, string> = {}) {
  const files = memoryFiles(content)
  const state: { write?: FileReason | undefined; read?: 'failed' | undefined; writes: number } = { writes: 0 }
  const wrapped: ReturnType<typeof memoryFiles> = {
    ...files,
    async update(root, entry, change: never, options?: object) {
      if (entry.endsWith('.jsonl')) state.writes++
      return entry.endsWith('.jsonl') && state.write
        ? { reason: state.write }
        : files.update(root, entry, change, options as never)
    },
    readText: async (root, entry, options) =>
      entry.endsWith('.jsonl') && state.read ? { reason: state.read } : files.readText(root, entry, options)
  }
  return { files: wrapped, state }
}

async function opened(content?: Record<string, string>) {
  const { files, state } = flakyFiles(content)
  const bench = agentBench({ files })
  bench.state.hidesAnswered = true
  const window = bench.runtime.environmentOpened(ROOT)
  await settle()
  return { bench, state, window }
}
type Bench = ReturnType<typeof agentBench>
const status = async (bench: Bench) => (await bench.overview())?.status
const texts = (bench: Bench) => bench.replies.map(({ text }) => text)

describe('Journal gerade nicht zu schreiben', () => {
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => void vi.useRealTimers())

  it.each(['locked', 'denied', 'no-space', 'changed', 'failed'] as const)(
    'hält das Ergebnis eines Gedankens im Speicher und stellt es zu, sobald es wieder geht (%s)',
    async (reason) => {
      const { bench, state } = await opened()
      bench.write('m1')
      await settle()
      state.write = reason
      bench.turns[0]!.finish(answer('Eins'))
      await settle()
      expect(bench.replies).toEqual([])
      // Der Status sagt es, und der Gedanke gilt noch als laufend: Beenden fragt nach ihm.
      expect(await status(bench)).toBe('journal-unavailable')
      expect(bench.runtime.running()).toBe(1)
      bench.write('m2')
      await settle()

      state.write = undefined
      await vi.advanceTimersByTimeAsync(MINUTE)
      expect(texts(bench)).toEqual(['Eins'])
      expect(await status(bench)).toBe('thinking')
      expect(bench.turns).toHaveLength(2)
      bench.turns[1]!.finish(answer('Zwei'))
      await settle()
      expect(texts(bench)).toEqual(['Eins', 'Zwei'])
      expect(vi.getTimerCount()).toBe(0)
      // Auch nach einem Neustart steht alles einmal da.
      bench.restart().environmentOpened(ROOT)
      await settle()
      expect(bench.turns).toHaveLength(2)
      expect(await status(bench)).toBe('waiting')
    }
  )

  it('schreibt schon beim nächsten Ereignis nach, ohne auf den Zeitgeber zu warten', async () => {
    const { bench, state } = await opened()
    bench.write('m1')
    await settle()
    state.write = 'locked'
    bench.turns[0]!.finish(answer('Eins'))
    // So lange, dass kein Termin mehr aussteht.
    await vi.advanceTimersByTimeAsync(24 * 60 * MINUTE)
    expect(vi.getTimerCount()).toBe(0)
    expect(state.writes).toBeLessThan(100)
    state.write = undefined
    bench.write('m2', undefined, 'c2')
    await settle()
    expect(texts(bench)).toEqual(['Eins'])
    expect(bench.turns).toHaveLength(2)
  })

  it('beginnt keinen Turn und stellt keine Antwort zu, bevor sein Beginn geschrieben ist', async () => {
    const { bench, state } = await opened()
    const { files } = bench
    const update = files.update.bind(files)
    // Der Beschluss gelingt, die Zeile zum Beginn (`sent`) danach nicht.
    let blocked = true
    let asked = 0
    files.update = async (root, entry, change: never, options) => {
      const text = new TextDecoder().decode(files.contents().get(entry))
      const isSent = text.trimEnd().split('\n').at(-1)?.includes('"kind":"tick"')
      if (blocked && entry.endsWith('.jsonl') && isSent && ++asked) return { reason: 'locked' }
      return update(root, entry, change, options as never)
    }
    bench.write('m1')
    await vi.advanceTimersByTimeAsync(MINUTE)
    expect(asked).toBeGreaterThan(1)
    expect(bench.turns).toEqual([])
    blocked = false
    await vi.advanceTimersByTimeAsync(MINUTE)
    expect(bench.turns).toHaveLength(1)
    blocked = true
    bench.turns[0]!.finish(answer('Eins'))
    await vi.advanceTimersByTimeAsync(MINUTE)
    expect(bench.chats.reply).not.toHaveBeenCalled()
    blocked = false
    await vi.advanceTimersByTimeAsync(MINUTE)
    expect(texts(bench)).toEqual(['Eins'])
    expect(state.writes).toBeGreaterThan(0)
  })

  it('nimmt eine Nachricht später auf, einmal, auch wenn erst das Lesen oder der Name des Journals scheitert', async () => {
    for (const fails of ['write', 'read', 'name'] as const) {
      const { files, state } = flakyFiles()
      const bench = agentBench({ files })
      bench.state.hidesAnswered = true
      if (fails === 'name') bench.state.journalName = undefined
      if (fails === 'write') state.write = 'locked'
      if (fails === 'read') state.read = 'failed'
      // Erst der Ordner, dann ist das Lesen überhaupt möglich.
      await files.makeFolder(ROOT, '.minimap/agents/assistant/journal' as never, { parents: true })
      bench.runtime.environmentOpened(ROOT)
      bench.write('m1')
      await vi.advanceTimersByTimeAsync(MINUTE)
      expect(await status(bench), fails).toBe('journal-unavailable')
      expect(bench.turns, fails).toEqual([])
      Object.assign(state, { write: undefined, read: undefined })
      bench.state.journalName = 'j1'
      await vi.advanceTimersByTimeAsync(MINUTE)
      expect(bench.turns, fails).toHaveLength(1)
      expect(await status(bench), fails).toBe('thinking')
      expect(vi.getTimerCount(), fails).toBe(0)
    }
  })

  it('führt ein Ergebnis auch zu Ende, wenn das Fenster inzwischen schließt', async () => {
    const { bench, state, window } = await opened()
    bench.write('m1')
    await settle()
    state.write = 'locked'
    bench.turns[0]!.finish(answer('Eins'))
    await settle()
    window.dispose()
    state.write = undefined
    await vi.advanceTimersByTimeAsync(MINUTE)
    expect(texts(bench)).toEqual(['Eins'])
  })

  it('versucht es beim nächsten Öffnen des Fensters erneut, auch wenn die Versuche verbraucht sind', async () => {
    const { bench, state, window } = await opened()
    bench.write('m1')
    await settle()
    state.write = 'no-space'
    bench.turns[0]!.finish(answer('Eins'))
    await vi.advanceTimersByTimeAsync(24 * 60 * MINUTE)
    window.dispose()
    state.write = undefined
    bench.runtime.environmentOpened(ROOT)
    await settle()
    expect(texts(bench)).toEqual(['Eins'])
  })

  it('nennt den Ausfall nicht weiter, wenn die Nachricht nicht mehr wartet, und lässt keinen Zeitgeber übrig', async () => {
    const { bench, state } = await opened()
    state.write = 'locked'
    bench.write('m1')
    await settle()
    expect(await status(bench)).toBe('journal-unavailable')
    bench.forget('m1')
    await vi.advanceTimersByTimeAsync(MINUTE)
    expect(await status(bench)).toBe('waiting')
    expect(vi.getTimerCount()).toBe(0)

    bench.write('m2')
    await settle()
    expect(vi.getTimerCount()).toBe(1)
    bench.runtime.dispose()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('nennt den Ausfall nicht weiter, sobald eine Sperre die Nachricht aufhält, und liest sie danach (M2-23)', async () => {
    const { bench, state } = await opened()
    state.write = 'locked'
    bench.write('m1')
    await settle()
    expect(await status(bench)).toBe('journal-unavailable')
    state.write = undefined
    bench.state.unsure = true
    await vi.advanceTimersByTimeAsync(MINUTE)
    expect(await status(bench)).not.toBe('journal-unavailable')
    bench.state.unsure = false
    await vi.advanceTimersByTimeAsync(MINUTE)
    expect(bench.turns).toHaveLength(1)
    expect(await status(bench)).toBe('thinking')
  })

  it('ruht endgültig, wenn das Journal beim Schreiben nicht mehr lesbar ist', async () => {
    const { bench, state } = await opened()
    bench.write('m1')
    await settle()
    state.write = 'not-text'
    bench.turns[0]!.finish(answer('Eins'))
    await settle()
    expect(vi.getTimerCount()).toBe(0)
    state.write = undefined
    bench.write('m2')
    await vi.advanceTimersByTimeAsync(MINUTE)
    expect(await status(bench)).toBe('journal-unavailable')
    expect(bench.replies).toEqual([])
    expect(bench.turns).toHaveLength(1)
  })
})
