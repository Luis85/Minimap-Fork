import { describe, expect, it } from 'vitest'
import { extended, longEnough, strokePath } from '@src/renderer/src/whiteboard/strokes'

describe('Whiteboard: Wege der Striche', () => {
  it('der Stift beginnt und endet, wo gezogen wurde, geglättet über die Mittelpunkte', () => {
    expect(strokePath({ tool: 'pen', points: [0, 0, 10, 0, 20, 10] })).toBe('M0,0 Q10,0 15,5 L20,10')
  })

  it('der Pfeil ist eine Gerade mit offener Spitze am Ende', () => {
    const path = strokePath({ tool: 'arrow', points: [0, 0, 100, 0] })
    expect(path.startsWith('M0,0 L100,0 M')).toBe(true)
    // Beide Seiten der Spitze liegen vor dem Ende, eine darüber, eine darunter.
    const [, first, second] = /M([-\d.,]+) L100,0 L([-\d.,]+)$/.exec(path) ?? []
    const wings = [first, second].map((wing) => wing!.split(',').map(Number))
    expect(wings.every(([x]) => x! < 100 && x! > 80)).toBe(true)
    expect(wings[0]![1]! * wings[1]![1]!).toBeLessThan(0)
  })

  it('die Spitze eines kurzen Pfeils ist höchstens halb so lang wie er', () => {
    const [, x] = /M([-\d.]+),/.exec(strokePath({ tool: 'arrow', points: [0, 0, 10, 0] }).slice(1)) ?? []
    expect(Number(x)).toBeGreaterThanOrEqual(5)
  })

  it('der Stift sammelt Punkte, der Pfeil kennt nur Anfang und Ende', () => {
    expect(extended('pen', [0, 0, 5, 5], { x: 9, y: 9 })).toEqual([0, 0, 5, 5, 9, 9])
    expect(extended('arrow', [0, 0, 5, 5], { x: 9, y: 9 })).toEqual([0, 0, 9, 9])
    expect(extended('arrow', [0, 0], { x: 9, y: 9 })).toEqual([0, 0, 9, 9])
  })

  it('ein Klick mit zitternder Hand ist kein Strich', () => {
    expect(longEnough([10, 10])).toBe(false)
    expect(longEnough([10, 10, 13, 8])).toBe(false)
    expect(longEnough([10, 10, 15, 10])).toBe(true)
    // Auch wer zum Anfang zurückkehrt, hat gezeichnet.
    expect(longEnough([10, 10, 10, 60, 10, 10])).toBe(true)
  })
})
