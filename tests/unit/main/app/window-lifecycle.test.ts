import { describe, expect, it } from 'vitest'
import { activateShows, closeBehavior, quitsWhenAllClosed } from '@src/main/app/window-lifecycle'

// Die Verdrahtung an die Hülle prüft `compose.test.ts`.
describe('Knopf Schließen (ADR 0025, app-rahmen/80)', () => {
  /** Einstellungen im Speicher, nur die Schlüssel, die `closeBehavior` braucht. */
  const memory = (closeButton: 'tray' | 'quit') => {
    const values: Record<string, unknown> = { closeButton, closeHintShown: false }
    return { get: (key: string) => values[key], set: (key: string, value: unknown) => void (values[key] = value) }
  }

  it.each([
    [true, 'tray', true],
    [true, 'quit', false],
    [false, 'tray', false],
    [false, 'quit', false]
  ] as const)('Tray da: %s, Einstellung %s: Schließen verbirgt: %s', (available, closeButton, hides) => {
    const settings = memory(closeButton)
    const behavior = closeBehavior({ available: () => available }, settings as never)
    expect(behavior.hidesOnClose()).toBe(hides)
  })

  it('gilt sofort, ohne Neustart: die Einstellung wird bei jedem Schließen gelesen', () => {
    const settings = memory('tray')
    const behavior = closeBehavior({ available: () => true }, settings as never)
    expect(behavior.hidesOnClose()).toBe(true)
    settings.set('closeButton', 'quit')
    expect(behavior.hidesOnClose()).toBe(false)
    settings.set('closeButton', 'tray')
    expect(behavior.hidesOnClose()).toBe(true)
  })
})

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
