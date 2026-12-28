import { describe, expect, it } from 'vitest'
import { linesWith } from '@src/main/adapters/claude-data/follow-lines'

describe('linesWith', () => {
  const from = (text: string) => linesWith(Buffer.from(text), ['--bg', 'fertig'])

  it('gibt nur Zeilen mit einer der Zeichenfolgen, jede einmal und in ihrer Reihenfolge', () => {
    expect(from('eins\nü fertig --bg --bg ä\nzwei\n--bg\ndrei fertig\nvier\n')).toBe(
      'ü fertig --bg --bg ä\n--bg\ndrei fertig\n'
    )
  })

  it('ohne Treffer nichts, auch eine letzte Zeile ohne Umbruch zählt', () => {
    expect(from('eins\nzwei\n')).toBe('')
    expect(from('')).toBe('')
    expect(from('eins\nfertig')).toBe('fertig')
  })
})
