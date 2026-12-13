import { describe, expect, it } from 'vitest'
import { entryPathOf, readRipgrepLine } from '@src/main/adapters/ripgrep/ripgrep-lines'

/** Eine Zeile `match`, wie ripgrep sie mit `--json` schreibt; Stellen in Bytes. */
function matchLine(path: string, text: string, submatches: { start: number; end: number }[], line = 3): string {
  return JSON.stringify({
    type: 'match',
    data: { path: { text: path }, lines: { text }, line_number: line, absolute_offset: 0, submatches }
  })
}

describe('JSON-Ausgabe von ripgrep lesen (suche/06)', () => {
  it('rechnet Byte-Stellen in Zeichen um, auch nach Umlauten, und nimmt das Zeilenende weg', () => {
    // „Grüße “ sind 6 Zeichen, aber 8 Bytes.
    const message = readRipgrepLine(
      matchLine('.\\.scratch\\a\\t.md', 'Grüße Suche hier\r\n', [{ start: 8, end: 13 }]),
      300
    )
    expect(message).toEqual({
      kind: 'match',
      match: { path: '.scratch/a/t.md', line: 3, column: 7, text: 'Grüße Suche hier', ranges: [{ start: 6, end: 11 }] },
      rawPath: '.\\.scratch\\a\\t.md'
    })
  })

  it('kürzt eine lange Zeile auf ein Stück um die erste Fundstelle, die Stellen rücken mit', () => {
    const text = `${'x'.repeat(1000)}Suche${'y'.repeat(1000)}`
    const message = readRipgrepLine(matchLine('a.js', text, [{ start: 1000, end: 1005 }]), 300)
    expect(message?.kind).toBe('match')
    if (message?.kind !== 'match') return
    expect(message.match.text).toHaveLength(300)
    expect(message.match.column).toBe(1001)
    const [range] = message.match.ranges
    expect(message.match.text.slice(range!.start, range!.end)).toBe('Suche')
  })

  it('lässt Pfade und Zeilen ohne UTF-8, andere Nachrichten und Unlesbares weg, erkennt `summary`', () => {
    const bytes = JSON.stringify({
      type: 'match',
      data: { path: { bytes: 'AAE=' }, lines: { text: 'x' }, line_number: 1, submatches: [{ start: 0, end: 1 }] }
    })
    expect(readRipgrepLine(bytes, 300)).toBeUndefined()
    expect(readRipgrepLine(JSON.stringify({ type: 'begin', data: { path: { text: 'a' } } }), 300)).toBeUndefined()
    expect(readRipgrepLine('{kaputt', 300)).toBeUndefined()
    expect(readRipgrepLine(JSON.stringify({ type: 'summary', data: {} }), 300)).toEqual({ kind: 'summary' })
  })

  it('lässt eine Nachricht `match` mit fehlenden oder falschen Feldern weg', () => {
    const valid = { path: { text: 'a' }, lines: { text: 'x' }, line_number: 1, submatches: [{ start: 0, end: 1 }] }
    const broken = [
      { ...valid, line_number: '1' },
      { ...valid, submatches: 'nein' },
      { ...valid, submatches: [{ start: -1, end: 1 }] },
      { ...valid, lines: 'x' },
      { ...valid, path: null }
    ]
    for (const data of broken) expect(readRipgrepLine(JSON.stringify({ type: 'match', data }), 300)).toBeUndefined()
    expect(readRipgrepLine(JSON.stringify({ type: 'match', data: valid }), 300)?.kind).toBe('match')
    expect(readRipgrepLine('null', 300)).toBeUndefined()
  })

  it('schreibt Pfade relativ mit / und ohne ./ vorn', () => {
    expect(entryPathOf('.\\src\\a.ts')).toBe('src/a.ts')
    expect(entryPathOf('./src/a.ts')).toBe('src/a.ts')
    expect(entryPathOf('.scratch/x.md')).toBe('.scratch/x.md')
  })
})
