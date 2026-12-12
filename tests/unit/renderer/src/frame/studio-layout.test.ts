import { describe, expect, it } from 'vitest'
import { leftCollapsed, studioFoldsLeft } from '@src/renderer/src/frame/studio-layout'

describe('Aufteilung im Studio (design-studio/16, N6)', () => {
  it('klappt die linke Seitenleiste nur im Studio und unter 1440 px ein', () => {
    expect(studioFoldsLeft(true, 1280)).toBe(true)
    expect(studioFoldsLeft(true, 1439)).toBe(true)
    expect(studioFoldsLeft(true, 1440)).toBe(false)
    expect(studioFoldsLeft(false, 1280)).toBe(false)
  })

  it('nimmt im Studio die eigene Wahl des Aufenthalts, sonst die Einstellung', () => {
    expect(leftCollapsed(false, true, undefined)).toBe(true)
    expect(leftCollapsed(true, true, false)).toBe(false)
    expect(leftCollapsed(false, false, true)).toBe(false)
    expect(leftCollapsed(true, false, undefined)).toBe(true)
  })
})
