/**
 * Das Leistungsprotokoll im Terminal von `minimap serve` (remote-control/516): alle fünf Sekunden eine Zeile mit Last,
 * Speicher, laufenden Chats und der längsten Pause. Der Kern schreibt es in eine eigene Datei
 * (`diagnostics/performance-log.ts`), solange es eingeschaltet ist; diese Ansicht liest sie nur mit.
 */
import * as v from 'valibot'
import type { ScreenLine } from '../ports/terminal-screen'
import type { Words } from './own-command'
import { readEntry } from './serve-log'
import { clockOf, createRolling } from './serve-rolling'

const sample = v.object({
  at: v.pipe(v.string(), v.isoTimestamp()),
  load: v.number(),
  memoryMb: v.number(),
  freeMb: v.number(),
  chats: v.number(),
  pauseMs: v.number()
})

/** Ab hier spürt man es am Handy: Der Server ist ausgelastet, antwortet lange nicht, oder dem Rechner fehlt Speicher. */
const BUSY_LOAD = 80
const LONG_PAUSE_MS = 1_000
const LOW_MB = 600
/** Zwischen den Spalten, und so breit ist jede mindestens. */
const GAP = '  '
const NARROW = 7

export function createServePerformance({ serve, language }: Words, since: Date) {
  const words = serve.menu.performance
  const rolling = createRolling(words)
  const number = new Intl.NumberFormat(language, { maximumFractionDigits: 1 })
  const { load, memory, free, chats, pause } = words.columns
  const columns = [load, memory, free, chats, pause]
  const widths = columns.map((name) => Math.max(name.length, NARROW))
  const row = (cells: readonly string[]): string =>
    cells.map((cell, at) => cell.padStart(widths[at] ?? NARROW)).join(GAP)
  let on = false
  return {
    ...rolling,
    isOn: (): boolean => on,
    turned: (to: boolean): void => void (on = to),
    /** `true`, wenn die Zeile eine Messung aus diesem Lauf ist. */
    add(line: string): boolean {
      const found = readEntry(sample, line)
      if (!found || new Date(found.at) < since) return false
      const { at, memoryMb, freeMb, pauseMs } = found
      const slow = found.load >= BUSY_LOAD || pauseMs >= LONG_PAUSE_MS || freeMb < LOW_MB
      const values = [
        `${found.load} %`,
        `${memoryMb} MB`,
        `${freeMb} MB`,
        String(found.chats),
        `${number.format(pauseMs / 1_000)} s`
      ]
      rolling.add({ text: clockOf(new Date(at)) + GAP + row(values), tone: slow ? 'warn' : undefined, counts: slow })
      return true
    },
    render(size: Parameters<typeof rolling.render>[0]): ScreenLine[] {
      const head = [
        { text: on ? words.on : words.off },
        { text: ' '.repeat(8) + GAP + row(columns), tone: 'quiet' as const }
      ]
      return rolling.render(size, head)
    }
  }
}
