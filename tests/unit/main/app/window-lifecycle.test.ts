import { describe, expect, it } from 'vitest'
import { activateShows, quitsWhenAllClosed } from '@src/main/app/window-lifecycle'

// Die Verdrahtung an die Hülle prüft `compose.test.ts`.
describe('Fenster-Lebenszyklus der App', () => {
  it.each([
    ['win32', true],
    ['linux', true],
    ['darwin', false]
  ] as const)('%s: App beendet sich beim letzten Fenster: %s', (platform, quits) => {
    expect(quitsWhenAllClosed(platform, false)).toBe(quits)
  })

  it('beendet sich beim letzten Fenster nicht, solange Schließen verbirgt (ADR 0025, app-rahmen/79)', () => {
    for (const platform of ['win32', 'linux', 'darwin'] as const) expect(quitsWhenAllClosed(platform, true)).toBe(false)
  })

  it('zeigt bei „activate“ ohne Fenster die Startseite, mit nur verborgenen das zuletzt benutzte, sonst nichts', () => {
    expect(activateShows({ open: 0, anyVisible: false })).toBe('start')
    // Das Dock unter macOS zeigt ein verborgenes Fenster wieder (ADR 0025, Q11).
    expect(activateShows({ open: 2, anyVisible: false })).toBe('last')
    expect(activateShows({ open: 2, anyVisible: true })).toBe('none')
  })
})
