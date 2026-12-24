/**
 * Eigenschaft von Leser und Schreiber der Whiteboard-Dateien (app-whiteboards/05). Fester `seed`: Jeder Lauf prüft
 * dieselben Fälle.
 */
import * as fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { INKS } from '@src/shared/whiteboard/board'
import { readWhiteboard, whiteboardText } from '@src/shared/whiteboard/file'

const params = { seed: 338, numRuns: 200 }

const id = fc.uuid()
const position = fc.integer({ min: -5000, max: 5000 })
const strokes = fc.uniqueArray(
  fc.record({
    id,
    tool: fc.constantFrom('pen' as const, 'arrow' as const),
    points: fc
      .array(fc.tuple(position, position), { minLength: 2, maxLength: 6 })
      .map((points): readonly number[] => points.flat()),
    color: fc.constantFrom(...Object.values(INKS))
  }),
  { selector: (stroke) => stroke.id, maxLength: 5 }
)
const notes = fc.uniqueArray(fc.record({ id, x: position, y: position, text: fc.string({ unit: 'binary' }) }), {
  selector: (note) => note.id,
  maxLength: 5
})
const boards = fc.record({ strokes, notes })

const textOf = (...args: Parameters<typeof whiteboardText>): string => {
  const written = whiteboardText(...args)
  if ('reason' in written) throw new Error(written.reason)
  return written.text
}

describe('Whiteboard als .canvas', () => {
  it('was geschrieben ist, liest sich wieder so, auch in eine vorhandene Datei', async () => {
    await fc.assert(
      fc.property(boards, boards, (first, second) => {
        const text = textOf(first)
        expect(readWhiteboard(text)).toEqual({ board: first })
        expect(readWhiteboard(textOf(second, { current: text }))).toEqual({ board: second })
      }),
      params
    )
  })

  it('irgendein Text ergibt einen Wert oder einen Grund, auch beim Schreiben darüber', async () => {
    await fc.assert(
      fc.property(fc.oneof(fc.json(), fc.string({ unit: 'binary' })), (text) => {
        expect(['not-a-whiteboard', 'newer-version', 'too-large', undefined]).toContain(
          (readWhiteboard(text) as { reason?: string }).reason
        )
        expect(whiteboardText({ strokes: [], notes: [] }, { current: text })).toHaveProperty('text')
      }),
      params
    )
  })
})
