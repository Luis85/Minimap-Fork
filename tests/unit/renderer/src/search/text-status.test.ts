import { describe, expect, it } from 'vitest'
import { textStatus } from '@src/renderer/src/search/text-status'
import type { SearchGroup } from '@src/renderer/src/search/app-search'

const hit = (id: string) => ({ id, source: 'text' as const, parts: [], icon: 'file' as const })
const groups: SearchGroup[] = [
  { id: 'in-0', hits: [hit('a'), hit('b')] },
  { id: 'in-1', hits: [hit('c')] }
]

describe('Zustand des Reiters „Text“ (suche/06)', () => {
  it('sagt unter zwei Zeichen nichts, dann Fehler vor „läuft“, „nichts“ oder die Zahlen', () => {
    expect(textStatus({ query: 's', busy: true, failed: 'missing', groups })).toEqual({ kind: 'short' })
    expect(textStatus({ query: 'su', busy: true, failed: 'missing', groups })).toEqual({
      kind: 'failed',
      reason: 'missing'
    })
    expect(textStatus({ query: 'su', busy: true, failed: undefined, groups })).toEqual({ kind: 'busy' })
    expect(textStatus({ query: 'su', busy: false, failed: undefined, groups: [] })).toEqual({ kind: 'none' })
    expect(textStatus({ query: 'su', busy: false, failed: undefined, groups })).toEqual({
      kind: 'found',
      lines: 3,
      files: 2
    })
  })
})
