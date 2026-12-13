/**
 * Liest die JSON-Ausgabe von ripgrep (`--json`): eine Nachricht je Zeile. Nur
 * `match` zählt; `summary` heißt, ripgrep lief bis zum Ende. Pfade und Zeilen,
 * die kein UTF-8 sind (`bytes` statt `text`), fallen weg. Die Ausgabe ist fremd:
 * gelesen mit Schemas, nie mit Casts.
 */
import * as v from 'valibot'
import type { TextLineMatch, TextRange } from '../../../shared/text-search'

/** Vor der ersten Fundstelle bleibt so viel stehen, wenn eine Zeile gekürzt wird. */
const LEAD = 80

/** Ein Text als UTF-8; ohne `text` (nur `bytes`) passt das Schema nicht. */
const utf8 = v.object({ text: v.string() })

const offset = v.pipe(v.number(), v.integer(), v.minValue(0))

const matchMessage = v.object({
  type: v.literal('match'),
  data: v.object({
    path: utf8,
    lines: utf8,
    line_number: v.pipe(v.number(), v.integer(), v.minValue(1)),
    submatches: v.array(v.object({ start: offset, end: offset }))
  })
})

const summaryMessage = v.object({ type: v.literal('summary') })

const ripgrepMessage = v.variant('type', [matchMessage, summaryMessage])

/** Der Pfad relativ zum Ordner, mit `/` und ohne `./` vorn. */
export function entryPathOf(path: string): string {
  return path.replace(/\\/g, '/').replace(/^(\.\/)+/, '')
}

/** Ein Byte-Abstand in UTF-8 als Abstand in der Zeichenkette (UTF-16). */
function charOffset(bytes: Buffer, at: number): number {
  return bytes.subarray(0, Math.min(at, bytes.length)).toString('utf8').length
}

/** Die Fundstellen in Zeichen statt Bytes, in der Zeile ohne Zeilenende. */
function rangesOf(line: string, submatches: readonly { start: number; end: number }[]): TextRange[] {
  const bytes = Buffer.from(line, 'utf8')
  return submatches.flatMap((raw) => {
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

type RipgrepMessage =
  | {
      kind: 'match'
      match: TextLineMatch
      /** Der Pfad, wie ripgrep ihn schrieb: Er sagt, unter welchem gesuchten Pfad die Datei lag. */
      rawPath: string
    }
  | { kind: 'summary' }
  | undefined

function parsed(raw: string): unknown {
  try {
    return JSON.parse(raw)
  } catch {
    return undefined
  }
}

/** Eine Zeile der Ausgabe; `undefined` für alles, was nicht zählt oder nicht lesbar ist. */
export function readRipgrepLine(raw: string, lineLength: number): RipgrepMessage {
  const message = v.safeParse(ripgrepMessage, parsed(raw))
  if (!message.success) return undefined
  if (message.output.type === 'summary') return { kind: 'summary' }
  const { path, lines, line_number: line, submatches } = message.output.data
  const text = lines.text.replace(/\r?\n$/, '')
  const ranges = rangesOf(text, submatches)
  if (!ranges.length) return undefined
  const column = ranges[0]!.start + 1
  return {
    kind: 'match',
    match: { path: entryPathOf(path.text), line, column, ...clipped(text, ranges, lineLength) },
    rawPath: path.text
  }
}
