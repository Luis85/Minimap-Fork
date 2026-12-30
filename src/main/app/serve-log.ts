/**
 * Das mitlaufende Protokoll im Terminal von `minimap serve` (remote-control/482). Die Zeilen kommen aus
 * `main.log` (`adapters/log-tail.ts`), nie über die Leitung zum Kern (`core-events.ts`): Dort stünde auch der Code zum
 * Koppeln. Hier bleiben die letzten stehen und lassen sich durchblättern.
 *
 * Gezeigt wird nur, was ab `since` geschah: Die Datei kennt auch frühere Läufe. Aufrufstellen eines Fehlers nennt nur sie.
 */
import * as v from 'valibot'
import type { ScreenKey, ScreenLine, ScreenSize } from '../ports/terminal-screen'
import { shown, type Words } from './own-command'

/** So viele Einträge bleiben; ältere stehen in der Datei. */
const KEPT = 2_000

const logEntry = v.looseObject({
  at: v.pipe(v.string(), v.isoTimestamp()),
  level: v.picklist(['error', 'warn', 'info', 'debug']),
  operation: v.string()
})
type LogLevel = v.InferOutput<typeof logEntry>['level']

interface Entry {
  /** Zählt durch, auch wenn alte Einträge wegfallen: So bleibt die Stelle beim Blättern stehen. */
  number: number
  level: LogLevel
  text: string
}

/** Felder, die in der Zeile nichts sagen oder schon vorn stehen. */
const LEFT_OUT: readonly string[] = ['at', 'level', 'operation', 'requestId', 'frames']

const clean = (text: string): string => shown(text.replaceAll(/\s+/gu, ' '))
const two = (part: number): string => String(part).padStart(2, '0')

/** Die Uhrzeit am Rechner, `17:52:36`. */
export function clockOf(at: Date): string {
  return [at.getHours(), at.getMinutes(), at.getSeconds()].map(two).join(':')
}

function valueOf(value: unknown): string {
  if (typeof value === 'string') return value
  if (Array.isArray(value)) return value.map(valueOf).join(', ')
  return JSON.stringify(value)
}

function read(line: string): v.InferOutput<typeof logEntry> | undefined {
  try {
    const parsed = v.safeParse(logEntry, JSON.parse(line))
    return parsed.success ? parsed.output : undefined
  } catch {
    return undefined
  }
}

/** Bricht um, damit auch eine lange Meldung ganz dasteht; die Folgezeilen rücken ein. */
function wrapped(text: string, columns: number): string[] {
  const width = Math.max(columns, 20)
  const characters = [...text]
  const lines = [characters.slice(0, width).join('')]
  for (let at = width; at < characters.length; at += width - 2)
    lines.push(`  ${characters.slice(at, at + width - 2).join('')}`)
  return lines
}

const isProblem = ({ level }: Entry): boolean => level === 'error' || level === 'warn'

export function createServeLog({ serve }: Words, since: Date) {
  const words = serve.menu.log
  let entries: Entry[] = []
  let count = 0
  const problems = { warn: 0, error: 0 }
  let onlyProblems = false
  /** Der unterste sichtbare Eintrag; ohne läuft die Ansicht mit. */
  let anchor: number | undefined
  /** Was zuletzt zu sehen war: So weit geht es noch hinauf, und so viel ist eine Seite. */
  let above = 0
  let page = 1

  const visible = (): Entry[] => (onlyProblems ? entries.filter(isProblem) : entries)

  /** Blättert um `by` Einträge, nach oben negativ; am Ende läuft die Ansicht wieder mit. */
  function move(by: number): void {
    const list = visible()
    const last = anchor === undefined ? list.length - 1 : list.findLastIndex(({ number }) => number <= (anchor ?? 0))
    const next = by < 0 ? last - Math.min(-by, above) : last + by
    anchor = next >= list.length - 1 ? undefined : list[Math.max(next, 0)]?.number
  }

  return {
    problems: (): Readonly<typeof problems> => problems,

    /** `true`, wenn die Zeile eine des Protokolls und aus diesem Lauf ist. */
    add(line: string): boolean {
      const found = read(line)
      if (!found || new Date(found.at) < since) return false
      const { at, level, operation } = found
      const details = Object.entries(found)
        .filter(([name, value]) => !LEFT_OUT.includes(name) && value !== undefined)
        .map(([name, value]) => clean(`${name}=${valueOf(value)}`))
      const text = [clockOf(new Date(at)), words.levels[level].padEnd(7), clean(operation), ...details].join('  ')
      entries.push({ number: ++count, level, text })
      if (entries.length > KEPT) entries = entries.slice(-KEPT)
      if (level === 'warn' || level === 'error') problems[level]++
      return true
    },

    /** Beim Öffnen: wieder am Ende. */
    follow: (): void => void (anchor = undefined),

    key(key: ScreenKey): void {
      if (key === 'up') move(-1)
      else if (key === 'down') move(1)
      else if (key === 'page-up') move(-page)
      else if (key === 'page-down') move(page)
      else if (key === 'home') move(-Infinity)
      else if (key === 'end') anchor = undefined
      else if (typeof key === 'object' && key.char.toLowerCase() === words.filterKey) {
        onlyProblems = !onlyProblems
        anchor = undefined
      }
    },

    render({ rows, columns }: ScreenSize): ScreenLine[] {
      const list = visible()
      const room = Math.max(rows - 3, 1)
      const last = anchor === undefined ? list.length - 1 : list.findLastIndex(({ number }) => number <= (anchor ?? 0))
      const body: ScreenLine[] = []
      // Ist die Stelle inzwischen weggefallen, beginnt die Ansicht beim ältesten Eintrag.
      let at = Math.max(last, 0)
      let cut = false
      const from = at
      for (; at >= 0 && body.length < room; at--) {
        const entry = list[at]
        if (!entry) break
        const tone = entry.level === 'warn' || entry.level === 'error' ? entry.level : undefined
        const lines = wrapped(entry.text, columns).map((text) => ({ text, tone }))
        // Passt der oberste nicht ganz, bleibt sein Ende stehen, und es geht noch weiter hinauf.
        cut = lines.length > room - body.length
        body.unshift(...lines.slice(-(room - body.length)))
      }
      above = at + 1 + (cut ? 1 : 0)
      page = Math.max(from - at - 1, 1)
      if (list.length === 0) body.push({ text: words.empty, tone: 'quiet' })
      const state = [
        onlyProblems ? words.onlyProblems : words.all,
        anchor === undefined ? words.following : words.paused(list.length - 1 - from)
      ]
      return [
        { text: `${words.title} · ${state.join(' · ')}`, tone: 'title' },
        ...body,
        ...Array.from({ length: Math.max(room - body.length, 0) }, () => ({ text: '' })),
        { text: '' },
        { text: words.keys, tone: 'quiet' }
      ]
    }
  }
}
