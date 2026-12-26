import { describe, expect, it } from 'vitest'
import { entryPath } from '@src/shared/brands'
import { removeField, setField } from '@src/shared/workflow/head'
import { featureInfo, readTicket, restoreTicket } from '@src/shared/workflow/markdown'

/** Ein fremder Kopf hält Minimap nicht an: Lesen und Schreiben bleiben bei jeder Zeile linear (workflow-board/92). */

const spaces = ' '.repeat(60_000)
const file = (head: string): string => `---\n${head}\n---\n# T\n`
/** Großzügig: Linear dauert jeder Fall höchstens einige Dutzend Millisekunden, sonst mehrere Sekunden. */
const LIMIT = 1000

function timeOf(run: () => unknown): number {
  const from = performance.now()
  run()
  return performance.now() - from
}

describe('Ein Kopf mit einer langen Zeile hält nicht an', () => {
  it.each([
    ['eine offene Liste', `x: [${spaces}y`],
    ['eine offene Liste mit Einträgen', `x: [${'a,'.repeat(10_000)}`],
    ['ein Eintrag, der keiner ist', `x:\n  - ${spaces}%`],
    ['ein Eintrag mit Kommentar', `x:\n  - ${spaces}# K`],
    ['ein Titel in Anführungszeichen', `title: "a${spaces}b"`],
    ['ein Titel in Klammern', `{ title: "a${spaces}b" }`]
  ])('beim Lesen: %s', (_name, head) => {
    expect(timeOf(() => featureInfo('a', file(head)))).toBeLessThan(LIMIT)
    expect(timeOf(() => readTicket(entryPath('.scratch/a/issues/01-a.md'), file(head), ''))).toBeLessThan(LIMIT)
  })

  it.each([
    ['ein Status mit vielen Leerzeichen', (head: string) => restoreTicket(head, `ready${spaces}x`), 'status: ready'],
    [
      'ein Kommentar hinter dem letzten Feld',
      (head: string) => removeField(head, 'x'),
      `{\n  x: 1 ${'# '.repeat(16)}\n}`
    ],
    [
      'viele Felder in einer Zeile',
      (head: string) => setField(head, 'x', 'y'),
      `{ ${Array.from({ length: 3000 }, (_, at) => `f${at}: 1`).join(', ')} }`
    ]
  ])('beim Schreiben: %s', (_name, write, head) => {
    expect(timeOf(() => write(file(head)))).toBeLessThan(LIMIT)
  })
})
