import { describe, expect, it } from 'vitest'
import { foldDiff, numberedSides } from '@src/renderer/src/git-bar/diff-fold'
import { lineDiff } from '@src/shared/util/line-diff'

const text = (lines: string[]) => (lines.length ? lines.join('\n') + '\n' : '')
const numbered = (n: number) => Array.from({ length: n }, (_, i) => 'z' + (i + 1))
/** Die Abschnitte als Kürzel je Zeile, die Lücken als Zahl ihrer Zeilen. */
function shape(before: string[], after: string[]) {
  const { view, gaps } = foldDiff(lineDiff(text(before), text(after)))
  return {
    hunks: view.hunks.map((hunk) => hunk.lines.map((line) => line.kind[0] + line.text)),
    gaps: gaps.map((gap) => gap.length)
  }
}

describe('foldDiff', () => {
  it('faltet lange gleiche Läufe vor, zwischen und nach Änderungen und lässt je eine Zeile stehen', () => {
    const before = numbered(20)
    const after = [...before]
    after[5] = 'neu6'
    after[14] = 'neu15'
    expect(shape(before, after)).toEqual({
      hunks: [
        ['cz5', 'rz6', 'aneu6', 'cz7'],
        ['cz14', 'rz15', 'aneu15', 'cz16']
      ],
      gaps: [4, 6, 4]
    })
  })

  it('faltet nur, wenn mindestens drei Zeilen wegfallen', () => {
    expect(shape(['a', 'b', 'c', 'd'], ['a', 'b', 'c', 'x'])).toEqual({
      hunks: [['ca', 'cb', 'cc', 'rd', 'ax']],
      gaps: [0]
    })
    // Zwischen zwei Änderungen bleiben je eine Zeile stehen: vier gleiche Zeilen falten nicht.
    expect(shape(['a', 'b', 'c', 'd', 'e', 'f'], ['x', 'b', 'c', 'd', 'e', 'y']).gaps).toEqual([0])
  })

  it('faltet bei einer neuen Datei nichts', () => {
    expect(shape([], ['a', 'b', 'c', 'd', 'e'])).toEqual({
      hunks: [['aa', 'ab', 'ac', 'ad', 'ae']],
      gaps: [0]
    })
  })

  it('klappt den Rest eines sehr langen Laufs von Änderungen ein, ohne eine Zeile zu verlieren (geteilte-domaene/11)', () => {
    const { view, gaps } = foldDiff(lineDiff('', text(numbered(2_500))))
    expect(view.hunks.map(({ lines }) => lines.length)).toEqual([1_000])
    expect(gaps.map((gap) => gap.length)).toEqual([0, 1_500])
    expect(gaps[1]?.[0]).toEqual({ kind: 'added', old: null, new: 1_001, text: 'z1001' })
    // Zwischen zwei Läufen bleibt die Reihenfolge, auch hinter einer Lücke aus Änderungen.
    const mixed = foldDiff(lineDiff(text(['a', 'k', 'z']), text([...numbered(1_200), 'k', 'x'])))
    expect(mixed.gaps.map((gap) => gap.length)).toEqual([0, 201])
    expect(mixed.view.hunks[1]?.lines.map(({ text: line }) => line)).toEqual(['k', 'z', 'x'])
  })

  it('behält die Nummern der gefalteten Zeilen', () => {
    const { gaps } = foldDiff(lineDiff(text(numbered(8)), text([...numbered(7), 'x'])))
    expect(gaps[0]?.map((line) => [line.old, line.new])).toEqual([
      [1, 1],
      [2, 2],
      [3, 3],
      [4, 4],
      [5, 5],
      [6, 6]
    ])
  })
})

describe('numberedSides', () => {
  it('lässt bei einer neuen Datei die alten Nummern weg, bei einer entfernten die neuen', () => {
    expect(numberedSides(foldDiff(lineDiff('', 'a\nb\n')))).toEqual(['new'])
    expect(numberedSides(foldDiff(lineDiff('a\nb\n', '')))).toEqual(['old'])
    expect(numberedSides(foldDiff(lineDiff('a\n', 'b\n')))).toEqual(['old', 'new'])
  })
})
