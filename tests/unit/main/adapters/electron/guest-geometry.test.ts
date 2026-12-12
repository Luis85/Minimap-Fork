import { describe, expect, it } from 'vitest'
import { coverBounds, isNewerGeometry } from '@src/main/adapters/electron/guest-geometry'

describe('Lage eines Gastes (Spike 03)', () => {
  it('rechnet das Rechteck mit dem Zoom der App-Seite', () => {
    expect(coverBounds({ x: 250, y: 40, width: 1000, height: 600 }, 1)).toEqual({
      x: 250,
      y: 40,
      width: 1000,
      height: 600
    })
    expect(coverBounds({ x: 100, y: 40, width: 400, height: 300 }, 1.5)).toEqual({
      x: 150,
      y: 60,
      width: 600,
      height: 450
    })
  })

  it('rundet die Kanten nach außen: links und oben ab, rechts und unten auf', () => {
    // Zoom 1,25: 250,5 × 1,25 = 313,125 → 313; (250,5 + 999,3) × 1,25 = 1562,25 → 1563.
    expect(coverBounds({ x: 250.5, y: 40.3, width: 999.3, height: 600.2 }, 1.25)).toEqual({
      x: 313,
      y: 50,
      width: 1250,
      height: 751
    })
    // Zoom 0,8: 313,3 × 0,8 = 250,64 → 250; (313,3 + 1000) × 0,8 = 1050,64 → 1051.
    expect(coverBounds({ x: 313.3, y: 50, width: 1000, height: 500 }, 0.8)).toEqual({
      x: 250,
      y: 40,
      width: 801,
      height: 400
    })
  })

  it('macht aus Rechenrauschen keinen Pixel mehr', () => {
    // 0,8 × 125 ist in Gleitkomma 100,00000000000001.
    expect(coverBounds({ x: 0, y: 0, width: 125, height: 125 }, 0.8)).toEqual({ x: 0, y: 0, width: 100, height: 100 })
  })

  it('verwirft gleiche und ältere Generationen', () => {
    const shown = { generation: 3, rect: { x: 0, y: 0, width: 10, height: 10 } }
    expect(isNewerGeometry(undefined, shown)).toBe(true)
    expect(isNewerGeometry(shown, { generation: 4, shown: false })).toBe(true)
    expect(isNewerGeometry(shown, { generation: 3, shown: false })).toBe(false)
    expect(isNewerGeometry(shown, { generation: 2, shown: false })).toBe(false)
  })
})
