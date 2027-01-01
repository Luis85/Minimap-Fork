/**
 * Das mitlaufende Protokoll im Terminal von `minimap serve` (remote-control/482). Die Zeilen kommen aus
 * `main.log` (`adapters/log-tail.ts`), nie über die Leitung zum Kern (`core-events.ts`): Dort stünde auch der Code zum
 * Koppeln. Blättern und Filtern: `serve-rolling.ts`.
 *
 * Gezeigt wird nur, was ab `since` geschah: Die Datei kennt auch frühere Läufe. Aufrufstellen eines Fehlers nennt nur sie.
 */
import * as v from 'valibot'
import type { Words } from './own-command'
import { clean, clockOf, createRolling } from './serve-rolling'

const logEntry = v.looseObject({
  at: v.pipe(v.string(), v.isoTimestamp()),
  level: v.picklist(['error', 'warn', 'info', 'debug']),
  operation: v.string()
})

/** Felder, die in der Zeile nichts sagen oder schon vorn stehen. */
const LEFT_OUT: readonly string[] = ['at', 'level', 'operation', 'requestId', 'frames']

function valueOf(value: unknown): string {
  if (typeof value === 'string') return value
  if (Array.isArray(value)) return value.map(valueOf).join(', ')
  return JSON.stringify(value)
}

/** Der Eintrag einer Zeile JSON nach `schema`; jede andere Zeile ist `undefined`. */
export function readEntry<S extends v.GenericSchema>(schema: S, line: string): v.InferOutput<S> | undefined {
  try {
    const parsed = v.safeParse(schema, JSON.parse(line))
    return parsed.success ? parsed.output : undefined
  } catch {
    return undefined
  }
}

export function createServeLog({ serve }: Words, since: Date) {
  const words = serve.menu.log
  const rolling = createRolling(words)
  const problems = { warn: 0, error: 0 }
  return {
    ...rolling,
    problems: (): Readonly<typeof problems> => problems,

    /** `true`, wenn die Zeile eine des Protokolls und aus diesem Lauf ist. */
    add(line: string): boolean {
      const found = readEntry(logEntry, line)
      if (!found || new Date(found.at) < since) return false
      const { at, level, operation } = found
      const details = Object.entries(found)
        .filter(([name, value]) => !LEFT_OUT.includes(name) && value !== undefined)
        .map(([name, value]) => clean(`${name}=${valueOf(value)}`))
      const text = [clockOf(new Date(at)), words.levels[level].padEnd(7), clean(operation), ...details].join('  ')
      const problem = level === 'warn' || level === 'error' ? level : undefined
      rolling.add({ text, tone: problem, counts: problem !== undefined })
      if (problem) problems[problem]++
      return true
    }
  }
}
