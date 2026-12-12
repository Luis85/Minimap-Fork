/**
 * Liest die JSON-Ausgabe von ripgrep (`--json`): eine Nachricht je Zeile. Nur
 * `match` zählt; `summary` heißt, ripgrep lief bis zum Ende. Pfade und Zeilen,
 * die kein UTF-8 sind (`bytes` statt `text`), fallen weg.
 */
import type { TextLineMatch, TextRange } from '../../../shared/text-search'

/** Vor der ersten Fundstelle bleibt so viel stehen, wenn eine Zeile gekürzt wird. */
const LEAD = 80

interface RawText {
  text?: unknown
}

interface RawSubmatch {
  start?: unknown
  end?: unknown
}

/** Der Pfad relativ zum Ordner, mit `/` und ohne `./` vorn. */
export function entryPathOf(path: string): string {
  return path.replace(/\\/g, '/').replace(/^(\.\/)+/, '')
}

/** Ein Byte-Abstand in UTF-8 als Abstand in der Zeichenkette (UTF-16). */
function charOffset(bytes: Buffer, offset: number): number {
  return bytes.subarray(0, Math.max(0, Math.min(offset, bytes.length))).toString('utf8').length
}

const textOf = (value: unknown): string | undefined =>
  typeof value === 'object' && value !== null && typeof (value as RawText).text === 'string'
    ? ((value as RawText).text as string)
    : undefined

/** Die Zeile ohne Zeilenende, die Fundstellen in Zeichen statt Bytes. */
function rangesOf(line: string, submatches: unknown): TextRange[] {
  if (!Array.isArray(submatches)) return []
  const bytes = Buffer.from(line, 'utf8')
  return submatches.flatMap((raw: RawSubmatch) => {
    if (typeof raw?.start !== 'number' || typeof raw.end !== 'number') return []
    const start = charOffset(bytes, raw.start)
    const end = Math.min(charOffset(bytes, raw.end), line.length)
    return end > start ? [{ start, end }] : []
  })
}

/** Eine lange Zeile als Stück um die erste Fundstelle; die Stellen rücken mit. */
function clipped(text: string, ranges: TextRange[], lineLength: number): { text: string; ranges: TextRange[] } {
  if (text.length <= lineLength) return { text, ranges }
  const from = Math.max(0, Math.min(ranges[0]!.start - LEAD, text.length - lineLength))
  const to = from + lineLength
  return {
    text: text.slice(from, to),
    ranges: ranges
      .filter(({ start }) => start >= from && start < to)
      .map(({ start, end }) => ({ start: start - from, end: Math.min(end, to) - from }))
  }
}

export type RipgrepMessage = { kind: 'match'; match: TextLineMatch } | { kind: 'summary' } | undefined

/** Eine Zeile der Ausgabe; `undefined` für alles, was nicht zählt oder nicht lesbar ist. */
export function readRipgrepLine(raw: string, lineLength: number): RipgrepMessage {
  let message: unknown
  try {
    message = JSON.parse(raw)
  } catch {
    return undefined
  }
  if (typeof message !== 'object' || message === null) return undefined
  const { type, data } = message as { type?: unknown; data?: Record<string, unknown> }
  if (type === 'summary') return { kind: 'summary' }
  if (type !== 'match' || typeof data !== 'object' || data === null) return undefined
  const path = textOf(data['path'])
  const full = textOf(data['lines'])
  const line = data['line_number']
  if (path === undefined || full === undefined || typeof line !== 'number') return undefined
  const text = full.replace(/\r?\n$/, '')
  const ranges = rangesOf(text, data['submatches'])
  if (!ranges.length) return undefined
  const column = ranges[0]!.start + 1
  return { kind: 'match', match: { path: entryPathOf(path), line, column, ...clipped(text, ranges, lineLength) } }
}
