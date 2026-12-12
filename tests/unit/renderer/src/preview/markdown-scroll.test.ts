import { describe, it, expect, vi } from 'vitest'
import { connectMarkdownScroll, positionAt, offsetAt } from '@src/renderer/src/preview/markdown-scroll'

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

it('markiert den Absatz an der Schreibmarke und scrollt ihn nur außerhalb der sichtbaren Vorschau ins Bild', () => {
  vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] })
  const reader = document.createElement('div')
  const scroller = document.createElement('div')
  for (const node of [reader, scroller]) Object.defineProperty(node, 'clientHeight', { value: 100 })
  reader.innerHTML = '<article><p data-source-block="0">Anfang</p><p data-source-block="1">Ende</p></article>'
  const first = reader.querySelector('p')!
  const last = reader.querySelectorAll('p')[1]!
  reader.getBoundingClientRect = () => new DOMRect(0, 30, 200, 100)
  first.getBoundingClientRect = () => new DOMRect(0, 50 - reader.scrollTop, 200, 170)
  last.getBoundingClientRect = () => new DOMRect(0, 220 - reader.scrollTop, 200, 60)
  const sync = connectMarkdownScroll({ scroller, lineTop: (line) => line * 20 }, reader, () => [
    { id: 0, kind: 'paragraph', startLine: 1, endLine: 2, start: 0, end: 6 },
    { id: 1, kind: 'paragraph', startLine: 4, endLine: 4, start: 8, end: 12 }
  ])
  try {
    sync.cursor(2)
    vi.advanceTimersToNextFrame()
    expect(first.hasAttribute('data-current-block')).toBe(true)
    expect(reader.scrollTop).toBe(0)
    sync.cursor(4)
    vi.advanceTimersToNextFrame()
    expect(last.hasAttribute('data-current-block')).toBe(true)
    expect(first.hasAttribute('data-current-block')).toBe(false)
    expect(reader.scrollTop).toBe(190)
    sync.cursor(1)
    vi.advanceTimersToNextFrame()
    expect(reader.scrollTop).toBe(20)
    expect(scroller.scrollTop).toBe(0)
  } finally {
    sync.dispose()
    vi.useRealTimers()
  }
  expect(reader.querySelector('[data-current-block]')).toBeNull()
})
