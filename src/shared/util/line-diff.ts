/**
 * Ein Zeilen-Diff zweier kurzer Texte als `DiffView` (mcp-server/08: der Diff vor dem Schreiben einer Projektdatei).
 * Gleicher Anfang und gleiches Ende fallen zuerst ab; nur die Mitte geht durch die längste gemeinsame Folge. Eine lange
 * Mitte zerfällt vorher an Zeilen, die auf jeder Seite einmal stehen (das Projekt-Kit, geteilte-domaene/11). Bei
 * gleicher Länge steht die alte Zeile über der neuen, wie bei `git diff`. Zeilenenden (`\n`, `\r\n`) zählen nicht.
 */
import type { DiffView } from '../git/diff-lines'

type Line = DiffView['hunks'][number]['lines'][number]

/** Über so viele Zeilen je Seite rechnet der Diff keine gemeinsame Folge mehr, sondern teilt erst (`anchors`). */
const MAX_MIDDLE_LINES = 2_000

/** Wie viele Zeilen je Seite schon davor stehen. */
interface Start {
  old: number
  new: number
}

const split = (text: string): string[] => (text === '' ? [] : text.replace(/\r?\n$/, '').split(/\r?\n/))

/** Erst alle alten, dann alle neuen Zeilen; für eine Mitte, die zu lang zum Vergleichen ist. */
const replaced = (before: string[], after: string[], start: Start): Line[] => [
  ...before.map((text, at): Line => ({ kind: 'removed', old: start.old + at + 1, new: null, text })),
  ...after.map((text, at): Line => ({ kind: 'added', old: null, new: start.new + at + 1, text }))
]

/** Je Zeile, die nur einmal vorkommt, ihre Stelle. */
function onceIn(lines: string[]): Map<string, number> {
  const places = new Map<string, number>()
  const often = new Set<string>()
  lines.forEach((text, at) => (places.has(text) ? often.add(text) : places.set(text, at)))
  for (const text of often) places.delete(text)
  return places
}

/**
 * Die Paare gleicher Zeilen, die auf jeder Seite genau einmal stehen, so viele, wie in beiden dieselbe Reihenfolge haben
 * (die längste steigende Folge, wie `git diff --patience`).
 */
function anchors(before: string[], after: string[]): { old: number; new: number }[] {
  const places = onceIn(after)
  /** Je Länge das Paar, mit dem eine Folge dieser Länge am frühesten endet; `previous` führt zum vorigen Paar. */
  type Link = { old: number; new: number; previous: Link | undefined }
  const ends: Link[] = []
  for (const [text, old] of onceIn(before)) {
    const next = places.get(text)
    if (next === undefined) continue
    let low = 0
    let high = ends.length
    while (low < high) {
      const half = (low + high) >> 1
      if (ends[half]!.new < next) low = half + 1
      else high = half
    }
    ends[low] = { old, new: next, previous: ends[low - 1] }
  }
  const found: { old: number; new: number }[] = []
  for (let link = ends.at(-1); link; link = link.previous) found.push({ old: link.old, new: link.new })
  return found.reverse()
}

/** Eine zu lange Mitte, zwischen den Ankern einzeln verglichen; ohne Anker erst alt, dann neu. */
function divided(before: string[], after: string[], start: Start): Line[] {
  const found = anchors(before, after)
  if (!found.length) return replaced(before, after, start)
  const lines: Line[] = []
  let from = { old: 0, new: 0 }
  for (const at of [...found, { old: before.length, new: after.length }]) {
    const origin = { old: start.old + from.old, new: start.new + from.new }
    for (const line of middle(before.slice(from.old, at.old), after.slice(from.new, at.new), origin)) lines.push(line)
    const text = before[at.old]
    if (text !== undefined)
      lines.push({ kind: 'context', old: start.old + at.old + 1, new: start.new + at.new + 1, text })
    from = { old: at.old + 1, new: at.new + 1 }
  }
  return lines
}

/** Je Zelle `(i, j)` die Länge der längsten gemeinsamen Folge von `before[i..]` und `after[j..]`. */
function lcsTable(before: string[], after: string[]): (i: number, j: number) => number {
  const width = after.length + 1
  const table = new Uint16Array((before.length + 1) * width)
  const at = (i: number, j: number): number => table[i * width + j]!
  for (let i = before.length - 1; i >= 0; i--)
    for (let j = after.length - 1; j >= 0; j--)
      table[i * width + j] = before[i] === after[j] ? at(i + 1, j + 1) + 1 : Math.max(at(i + 1, j), at(i, j + 1))
  return at
}

/** Die Mitte über die längste gemeinsame Folge. */
function middle(before: string[], after: string[], start: Start): Line[] {
  if (before.length > MAX_MIDDLE_LINES || after.length > MAX_MIDDLE_LINES) return divided(before, after, start)
  const lcs = lcsTable(before, after)
  const lines: Line[] = []
  let i = 0
  let j = 0
  const removed = (): boolean => j === after.length || lcs(i + 1, j) >= lcs(i, j + 1)
  while (i < before.length || j < after.length) {
    if (i < before.length && before[i] === after[j]) {
      lines.push({ kind: 'context', old: start.old + i + 1, new: start.new + j + 1, text: before[i]! })
      i++
      j++
    } else if (i < before.length && removed()) {
      lines.push({ kind: 'removed', old: start.old + i + 1, new: null, text: before[i]! })
      i++
    } else {
      lines.push({ kind: 'added', old: null, new: start.new + j + 1, text: after[j]! })
      j++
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
    ...middle(old.slice(head, old.length - tail), next.slice(head, next.length - tail), { old: head, new: head }),
    ...context(old.length - tail, tail, next.length - old.length)
  ]
  return { binary: false, hunks: [{ header: '', lines }] }
}
