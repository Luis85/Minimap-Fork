import { describe, expect, it } from 'vitest'
import { erasedBy, farEnough, hitsStroke, inkShape, PEN_PRESETS, SAMPLE_POINTS } from '@src/renderer/src/canvas/ink'
import type { Stroke } from '@src/shared/canvas/strokes'

const stroke = (id: string, points: number[], width = 4): Stroke => ({
  id,
  points,
  tool: 'pen',
  color: undefined,
  width,
  opacity: 100,
  tip: 'round'
})

describe('Form eines Strichs (whiteboard-canvas/03)', () => {
  it('zeichnet einen Punkt als Kreis mit halber Dicke', () => {
    expect(inkShape([5, 6], { width: 8, tip: 'round' })).toEqual({ kind: 'dot', cx: 5, cy: 6, r: 4 })
  })

  it('zeichnet rund und flach als geglättete Linie mit passendem Ende', () => {
    const round = inkShape([0, 0, 10, 0, 20, 10], { width: 4, tip: 'round' })
    expect(round).toEqual({ kind: 'line', d: 'M0,0 Q10,0 15,5 L20,10', width: 4, cap: 'round' })
    expect(inkShape([0, 0, 10, 0], { width: 4, tip: 'flat' })).toMatchObject({ cap: 'butt' })
  })

  it('zeichnet auslaufend und schräg als Fläche', () => {
    expect(inkShape(SAMPLE_POINTS, { width: 12, tip: 'taper' })).toMatchObject({ kind: 'area' })
    const chisel = inkShape([0, 0, 10, 0], { width: 10, tip: 'chisel' })
    expect(chisel).toEqual({ kind: 'area', d: 'M-2.1,4.55 L7.9,4.55 L12.1,-4.55 L2.1,-4.55Z' })
  })

  it('hat für jedes Werkzeug eigene Vorgaben', () => {
    expect(new Set(Object.values(PEN_PRESETS).map((p) => p.tip))).toEqual(new Set(['round', 'taper', 'flat']))
  })
})

describe('Radierer', () => {
  const line = stroke('a', [0, 0, 100, 0])
  const dot = stroke('b', [50, 50], 10)

  it('trifft einen Strich innerhalb der halben Dicke und des Spielraums', () => {
    expect(hitsStroke(line, [50, 3], 1)).toBe(true)
    expect(hitsStroke(line, [50, 4], 1)).toBe(false)
    expect(hitsStroke(dot, [54, 50], 0)).toBe(true)
  })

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
