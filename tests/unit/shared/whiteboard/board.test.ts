import { describe, expect, it } from 'vitest'
import { emptyBoard, isEmpty, withStroke } from '@src/shared/whiteboard/board'

const stroke = { tool: 'pen', points: [0, 0, 10, 10], color: '#fff' } as const

describe('Whiteboard: Striche', () => {
  it('ein neuer Strich steht oben, das alte Whiteboard bleibt unverändert', () => {
    const before = withStroke(emptyBoard, { ...stroke, points: [...stroke.points] })
    const after = withStroke(before, { tool: 'arrow', points: [1, 2, 30, 40], color: '#000' })
    expect(before.strokes).toHaveLength(1)
    expect(after.strokes.map(({ tool }) => tool)).toEqual(['pen', 'arrow'])
    expect(after.strokes[0]).toBe(before.strokes[0])
  })

  it('jeder Strich hat eine eigene ID wie die Knoten einer Canvas', () => {
    const board = withStroke(withStroke(emptyBoard, { ...stroke, points: [0, 0] }), { ...stroke, points: [0, 0] })
    const ids = board.strokes.map(({ id }) => id)
    expect(new Set(ids).size).toBe(2)
    expect(ids[0]).toMatch(/^[0-9a-f]{16}$/)
  })

  it('leer ist es nur ohne Striche', () => {
    expect(isEmpty(emptyBoard)).toBe(true)
    expect(isEmpty(withStroke(emptyBoard, { ...stroke, points: [0, 0] }))).toBe(false)
  })
})
