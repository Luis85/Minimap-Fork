/**
 * Der Zeilen-Diff vor dem Schreiben einer Projektdatei (mcp-server/08): alle Zeilen, Nummern alt und neu, die alte
 * Zeile über der neuen, Zeilenenden zählen nicht.
 */
import { describe, expect, it } from 'vitest'
import { lineDiff } from '@src/shared/util/line-diff'

const kinds = (before: string, after: string) =>
  lineDiff(before, after).hunks.flatMap((hunk) => hunk.lines.map((line) => `${line.kind[0]} ${line.text}`))

describe('lineDiff', () => {
  it('ohne Unterschied: kein Abschnitt', () => {
    expect(lineDiff('a\nb\n', 'a\r\nb\r\n')).toEqual({ binary: false, hunks: [] })
  })

  it('aus dem Nichts: jede Zeile neu, ab 1 gezählt', () => {
    expect(lineDiff('', 'a\nb\n').hunks[0]?.lines).toEqual([
      { kind: 'added', old: null, new: 1, text: 'a' },
      { kind: 'added', old: null, new: 2, text: 'b' }
    ])
  })

  it('eine geänderte Zeile: erst die alte, dann die neue', () => {
    expect(kinds('a\nb\nc\n', 'a\nB\nc\n')).toEqual(['c a', 'r b', 'a B', 'c c'])
  })

  it('zählt alt und neu getrennt, auch hinter eingefügten Zeilen', () => {
    const lines = lineDiff('a\nz\n', 'a\nx\ny\nz\n').hunks[0]!.lines
    expect(lines.at(-1)).toEqual({ kind: 'context', old: 2, new: 4, text: 'z' })
    expect(lines[1]).toEqual({ kind: 'added', old: null, new: 2, text: 'x' })
  })

  it('in der Mitte über die gemeinsame Folge', () => {
    expect(kinds('k\na\nb\nc\nk\n', 'k\nb\nx\nc\nk\n')).toEqual(['c k', 'r a', 'c b', 'a x', 'c c', 'c k'])
  })

  it('vergleicht auch eine lange Mitte: nur die geänderten Zeilen, mit den richtigen Nummern (geteilte-domaene/11)', () => {
    const old = Array.from({ length: 9_000 }, (_, at) => (at % 3 ? `zeile ${at}` : '}'))
    const next = ['neuer kopf', ...old.slice(1, 4_000), 'eingefügt', ...old.slice(4_000, 8_999), 'zeile z']
    const lines = lineDiff(old.join('\n'), next.join('\n')).hunks[0]!.lines
    expect(lines.filter(({ kind }) => kind !== 'context')).toEqual([
      { kind: 'removed', old: 1, new: null, text: '}' },
      { kind: 'added', old: null, new: 1, text: 'neuer kopf' },
      { kind: 'added', old: null, new: 4_001, text: 'eingefügt' },
      { kind: 'removed', old: 9_000, new: null, text: 'zeile 8999' },
      { kind: 'added', old: null, new: 9_001, text: 'zeile z' }
    ])
    expect(lines.filter((line) => line.old !== null).map(({ text }) => text)).toEqual(old)
    expect(lines.filter((line) => line.new !== null).map(({ text }) => text)).toEqual(next)
  })

  it('eine lange Mitte ohne gemeinsame Zeile: erst alle alten, dann alle neuen', () => {
    const [old, next] = ['a', 'b'].map((side) => Array.from({ length: 2_500 }, (_, at) => `${side}${at}`))
    const shown = kinds(old!.join('\n'), next!.join('\n'))
    expect(shown).toEqual([...old!.map((text) => `r ${text}`), ...next!.map((text) => `a ${text}`)])
  })
})
