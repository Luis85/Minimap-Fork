import { describe, it, expect } from 'vitest'
import { positionAt, offsetAt } from '@src/renderer/src/preview/markdown-scroll'

describe('Absätze und Codeblöcke zwischen Quelle und Vorschau (dateien/68)', () => {
  it('bewahrt die Position innerhalb verschieden hoher Blöcke in beiden Richtungen', () => {
    const source = [0, 80, 100, 300]
    const reader = [30, 120, 240, 330]
    const position = positionAt(source.length, (index) => source[index]!, 90)
    expect(position).toEqual({ index: 1, fraction: 0.5 })
    expect(offsetAt(reader.length, (index) => reader[index]!, position)).toBe(180)
    expect(positionAt(reader.length, (index) => reader[index]!, 180)).toEqual(position)
    expect(offsetAt(source.length, (index) => source[index]!, position)).toBe(90)
  })
  it('behält nach einem nachgeladenen Bild denselben Absatz und überspringt versteckte Blöcke', () => {
    const points = [0, 100, 100, 200]
    const position = positionAt(points.length, (index) => points[index]!, 125)
    expect(position.index).toBe(2)
    points[2] = 400
    points[3] = 500
    expect(offsetAt(points.length, (index) => points[index]!, position)).toBe(425)
  })
})
