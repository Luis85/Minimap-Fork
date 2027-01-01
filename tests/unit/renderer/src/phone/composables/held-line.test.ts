/** Die oberste sichtbare Zeile hält die Leseposition (remote-control/218); happy-dom kennt keine Höhen. */
import { expect, it, vi } from 'vitest'
import { heldLine } from '@src/renderer/src/phone/composables/held-line'

/** Stapelt die Kinder untereinander; `height` je Zeile. */
function column(heights: number[], scrolled: number) {
  const box = document.createElement('div')
  const rows = heights.map((height) => Object.assign(document.createElement('p'), { height }))
  box.append(...rows)
  document.body.replaceChildren(box)
  box.getBoundingClientRect = () => new DOMRect(0, 0, 100, 100)
  const topOf = (row: Element): number =>
    [...box.children]
      .slice(0, [...box.children].indexOf(row))
      .reduce((sum, item) => sum + (Reflect.get(item, 'height') as number), -scrolled)
  const place = (row: Element & { height: number }) =>
    (row.getBoundingClientRect = vi.fn(() => new DOMRect(0, topOf(row), 100, row.height)))
  rows.forEach(place)
  return { box, rows, add: (height: number) => Object.assign(document.createElement('p'), { height }), place }
}

it('sagt, um wie viel sie sich verschob, wenn darüber etwas dazukommt oder wächst', () => {
  const { box, rows, add, place } = column([40, 40, 40, 40], 90)
  const line = heldLine()
  line.note(box)
  expect(line.shift(box)).toBe(0)
  const branch = add(62)
  place(branch)
  rows[0]!.after(branch)
  expect(line.shift(box)).toBe(62)
  rows[1]!.height += 8
  expect(line.shift(box)).toBe(70)
  // Darunter zählt nichts.
  rows[3]!.height += 100
  expect(line.shift(box)).toBe(70)
})

it('nimmt, worin die Zeile stand, wenn die Seite sie selbst neu zeichnet', () => {
  const { box, rows } = column([40, 40], 50)
  const word = document.createElement('p')
  const message = document.createElement('div')
  message.getBoundingClientRect = () => new DOMRect(0, -10, 100, 40)
  word.getBoundingClientRect = () => new DOMRect(0, -10, 100, 40)
  message.append(word)
  rows[1]!.replaceWith(message)
  const line = heldLine()
  line.note(box)
  word.remove()
  message.getBoundingClientRect = () => new DOMRect(0, 20, 100, 40)
  expect(line.shift(box)).toBe(30)
})

it('findet unter 500 Zeilen mit wenigen Blicken die richtige', () => {
  const { box, rows } = column(
    Array.from({ length: 500 }, () => 40),
    12_010
  )
  heldLine().note(box)
  const looked = rows.filter((row) => vi.mocked(row.getBoundingClientRect).mock.calls.length)
  expect(looked).toContain(rows[300])
  expect(looked.length).toBeLessThan(12)
})
