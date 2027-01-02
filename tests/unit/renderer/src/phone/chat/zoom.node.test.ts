import { expect, it } from 'vitest'
import { around, held, pinched, toggled, whole } from '@src/renderer/src/phone/chat/zoom'

const area = { width: 400, height: 600 }

it('vergrößert um die Finger: Was darunter liegt, bleibt dort', () => {
  const zoom = around(whole, 2, { x: 50, y: -30 })
  expect(zoom).toEqual({ scale: 2, x: -50, y: 30 })
  // Der Punkt des Bilds unter den Fingern: (at - verschoben) / Größe.
  expect((50 - zoom.x) / zoom.scale).toBe(50)
})

it('folgt zwei Fingern mit Größe und Mitte', () => {
  const before = [
    { x: -10, y: 0 },
    { x: 10, y: 0 }
  ] as const
  const now = [
    { x: -10, y: 20 },
    { x: 30, y: 20 }
  ] as const
  expect(pinched(whole, before, now)).toEqual({ scale: 2, x: 10, y: 20 })
})

it('bleibt zwischen ganz und sechsfach und verlässt die Fläche nicht', () => {
  expect(held({ scale: 0.4, x: 90, y: 90 }, area)).toMatchObject(whole)
  expect(held({ scale: 9, x: 5_000, y: -5_000 }, area)).toEqual({ scale: 6, x: 1_000, y: -1_500 })
})

it('wechselt mit einem Doppeltipp zwischen nah und ganz', () => {
  const near = toggled(whole, { x: 0, y: 0 })
  expect(near.scale).toBeGreaterThan(1)
  expect(toggled(near, { x: 5, y: 5 })).toEqual(whole)
})
