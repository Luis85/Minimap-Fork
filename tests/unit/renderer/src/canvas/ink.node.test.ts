import { describe, expect, it } from 'vitest'
import { erasedBy, farEnough, PEN_PRESETS } from '@src/renderer/src/canvas/ink'
import type { Stroke } from '@src/shared/whiteboard/stroke'

const stroke = (id: string, points: number[], width = 4): Stroke => ({
  id,
  points,
  tool: 'pen',
  width,
  opacity: 100,
  tip: 'round'
})

describe('Stifte (whiteboard-canvas/03)', () => {
  it('hat für jedes Werkzeug eigene Vorgaben', () => {
    expect(new Set(Object.values(PEN_PRESETS).map((p) => p.tip))).toEqual(new Set(['round', 'taper', 'flat']))
  })
})

describe('Radierer', () => {
  const line = stroke('a', [0, 0, 100, 0])
  const dot = stroke('b', [50, 50], 10)

  it('überspringt bei schneller Bewegung nichts und zählt jeden Strich einmal', () => {
    const hit = erasedBy([line, dot], [50, -40], [50, 80], { step: 2, slack: 0, skip: new Set() })
    expect(hit).toEqual(['a', 'b'])
    expect(erasedBy([line, dot], [50, -40], [50, 80], { step: 2, slack: 0, skip: new Set(['a']) })).toEqual(['b'])
  })

  it('nimmt nur Punkte auf, die weit genug auseinanderliegen', () => {
    expect(farEnough([], [0, 0], 1)).toBe(true)
    expect(farEnough([0, 0], [0.5, 0], 1)).toBe(false)
    expect(farEnough([0, 0], [2, 0], 1)).toBe(true)
  })
})
