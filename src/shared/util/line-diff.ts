/**
 * Ein Zeilen-Diff zweier kurzer Texte als `DiffView` (mcp-server/08: der Diff vor dem Schreiben einer Projektdatei).
 * Gleicher Anfang und gleiches Ende fallen zuerst ab; nur die Mitte geht durch die längste gemeinsame Folge. Bei
 * gleicher Länge steht die alte Zeile über der neuen, wie bei `git diff`. Zeilenenden (`\n`, `\r\n`) zählen nicht.
 */
import type { DiffView } from '../git/diff-lines'

type Line = DiffView['hunks'][number]['lines'][number]

/** Über so viele Zeilen je Seite in der Mitte rechnet der Diff keine gemeinsame Folge mehr: erst alt, dann neu. */
const MAX_MIDDLE_LINES = 2_000

const split = (text: string): string[] => (text === '' ? [] : text.replace(/\r?\n$/, '').split(/\r?\n/))

/** Die Mitte über die längste gemeinsame Folge; `start` zählt die gleichen Zeilen davor. */
function middle(before: string[], after: string[], start: number): Line[] {
  const rows = before.length
  const cols = after.length
  if (rows > MAX_MIDDLE_LINES || cols > MAX_MIDDLE_LINES)
    return [
      ...before.map((text, at): Line => ({ kind: 'removed', old: start + at + 1, new: null, text })),
      ...after.map((text, at): Line => ({ kind: 'added', old: null, new: start + at + 1, text }))
    ]
  const width = cols + 1
  const lcs = new Uint16Array((rows + 1) * width)
  for (let i = rows - 1; i >= 0; i--)
    for (let j = cols - 1; j >= 0; j--)
      lcs[i * width + j] =
        before[i] === after[j]
          ? lcs[(i + 1) * width + j + 1]! + 1
          : Math.max(lcs[(i + 1) * width + j]!, lcs[i * width + j + 1]!)
  const lines: Line[] = []
  let i = 0
  let j = 0
  while (i < rows || j < cols) {
    if (i < rows && j < cols && before[i] === after[j]) {
      lines.push({ kind: 'context', old: start + i + 1, new: start + j + 1, text: before[i]! })
      i++
      j++
    } else if (i < rows && (j === cols || lcs[(i + 1) * width + j]! >= lcs[i * width + j + 1]!)) {
      lines.push({ kind: 'removed', old: start + i + 1, new: null, text: before[i++]! })
    } else {
      lines.push({ kind: 'added', old: null, new: start + j + 1, text: after[j++]! })
    }
  }
  return lines
}

/** Der Diff von `before` nach `after` mit allen Zeilen, ein Abschnitt ohne Kopf; ohne Unterschied keiner. */
export function lineDiff(before: string, after: string): DiffView {
  const old = split(before)
  const next = split(after)
  let head = 0
  while (head < old.length && head < next.length && old[head] === next[head]) head++
  let tail = 0
  while (
    tail < old.length - head &&
    tail < next.length - head &&
    old[old.length - 1 - tail] === next[next.length - 1 - tail]
  )
    tail++
  if (head === old.length && head === next.length) return { binary: false, hunks: [] }
  const context = (from: number, count: number, shift: number): Line[] =>
    old
      .slice(from, from + count)
      .map((text, at) => ({ kind: 'context', old: from + at + 1, new: from + at + 1 + shift, text }))
  const lines = [
    ...context(0, head, 0),
    ...middle(old.slice(head, old.length - tail), next.slice(head, next.length - tail), head),
    ...context(old.length - tail, tail, next.length - old.length)
  ]
  return { binary: false, hunks: [{ header: '', lines }] }
}
