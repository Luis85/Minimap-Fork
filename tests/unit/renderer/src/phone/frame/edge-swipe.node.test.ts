import { expect, it } from 'vitest'
import { counts, edgeAt, inward, isSwipe, progress } from '@src/renderer/src/phone/frame/edge-swipe'

it('beginnt nur am Rand', () => {
  expect([0, 24, 25, 195, 365, 366, 390].map((x) => edgeAt(x, 390))).toEqual([
    'left',
    'left',
    undefined,
    undefined,
    undefined,
    'right',
    'right'
  ])
})

it('zählt nur, was vom Rand ins Bild geht', () => {
  expect(inward('left', 30)).toBe(30)
  expect(inward('left', -30)).toBe(0)
  expect(inward('right', -30)).toBe(30)
  expect(inward('right', 30)).toBe(0)
})

it('unterscheidet den Wisch vom Rollen, sobald sich der Finger genug bewegte', () => {
  expect(isSwipe('left', 3, 2)).toBeUndefined()
  expect(isSwipe('left', 9, 3)).toBe(true)
  expect(isSwipe('left', 3, 9)).toBe(false)
  expect(isSwipe('left', -9, 0)).toBe(false)
  expect(isSwipe('right', -9, 3)).toBe(true)
})

it('gilt weit genug oder schnell genug', () => {
  expect(progress(36, false)).toBe(0.5)
  expect(progress(200, false)).toBe(1)
  expect(counts(72, 0, false)).toBe(true)
  expect(counts(60, 0.1, false)).toBe(false)
  expect(counts(30, 0.8, false)).toBe(true)
  expect(counts(10, 3, false)).toBe(false)
  // Wer zurückzieht, bricht ab.
  expect(counts(60, -1, false)).toBe(false)
})
