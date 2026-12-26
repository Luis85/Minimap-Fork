import * as fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { removeField, setField } from '@src/shared/workflow/head'
import { edit, normalize } from '@src/shared/workflow/head-lines'
import { appendComment, archiveTicket, restoreTicket, setCriterion, setStatus } from '@src/shared/workflow/markdown'

/** In einer Datei mit gemischten Zeilenenden bleibt alles außerhalb der geänderten Stelle bytegleich (TK3). */

describe('gemischte Zeilenenden', () => {
  const REST = '# T\r\n\r\nText\r\nText\n'

  it.each([
    ['status: ready-for-agent # K\na: 1 # k', 'status: archived\na: 1 # k'],
    ['  status: ready-for-agent\n  a: 1', '  status: archived\n  a: 1'],
    ['status: >-\n  ready-for-agent\na: 1 # k', 'status: archived\na: 1 # k'],
    ['{ status: ready-for-agent }', '{ status: archived }']
  ])('ein Status im Kopf lässt den Text, wie er ist: %j', (before, after) => {
    expect(setStatus(`---\n${before}\n---\n${REST}`, 'archived')).toBe(`---\n${after}\n---\n${REST}`)
  })

  it('im Text wechselt nur das Statuswort', () => {
    const text = (status: string) => `---\n{ status: ${status} }\n---\n# T\r\n\r\n**Status:** ${status} — K\n\nText\r\n`
    expect(setStatus(text('claimed'), 'archived')).toBe(text('archived'))
  })

  it('auch ohne Status im Kopf, beim Abhaken und beim Vermerk', () => {
    const text = '# T\n\r\n**Status:** claimed\n\r\n- [ ] a\r\n- [ ] b\n'
    const archived = archiveTicket(text, 'claimed')
    expect(archived).toBe(`---\r\narchived_from: claimed\r\n---\r\n\r\n${text.replace('claimed', 'archived')}`)
    expect(restoreTicket(archived, 'claimed')).toBe(text)
    expect(setCriterion(text, 0, true)).toBe(text.replace('[ ] a', '[x] a'))
    expect(appendComment(text, 'N')).toBe(`${text}\r\n## Comments\r\n\r\n- N\r\n`)
  })
})

it('eine Änderung ersetzt eine Stelle; davor und dahinter bleibt jedes Byte', async () => {
  const piece = fc.constantFrom('a', 'b', '\n', '\r\n', '\r', '')
  const text = fc.array(piece, { maxLength: 14 }).map((parts) => parts.join(''))
  await fc.assert(
    fc.property(text, fc.nat(14), fc.nat(4), fc.stringMatching(/^[ab\n]{0,4}$/), (source, at, length, added) => {
      const before = normalize(source)
      const after = before.slice(0, at) + added + before.slice(at + length)
      const written = edit(source, () => after)
      expect(normalize(written)).toBe(after)
      expect(edit(source, (same) => same)).toBe(source)
    }),
    { numRuns: 5000 }
  )
})

it('setzen und entfernen ergibt die Datei wieder, in jeder Mischung', async () => {
  const eol = fc.constantFrom('\n', '\r\n')
  await fc.assert(
    fc.property(fc.array(eol, { minLength: 7, maxLength: 7 }), (ends) => {
      const lines = ['---', 'title: A', 'type: bug # K', '---', '# 01: A', '', 'Text']
      const text = lines.map((line, at) => line + ends[at]).join('')
      expect(removeField(setField(text, 'stage', 'build'), 'stage')).toBe(text)
    })
  )
})
