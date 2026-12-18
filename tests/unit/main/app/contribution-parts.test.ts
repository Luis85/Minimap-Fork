/** Der Behälter der Beiträge mit dem Tray im Zusammenbau (erweiterungen/05): Schalten zeichnet den Tray neu (07). */
import { describe, expect, it, vi } from 'vitest'
import { composeContributions } from '@src/main/app/contribution-parts'
import { fakeAppTray } from '@tests/fakes/app-tray'

function setup() {
  const fake = fakeAppTray({ available: true })
  const windows = { bringAppToFront: vi.fn(), registry: { environmentPages: () => [], focusPage: vi.fn() } }
  const parts = {
    windows: () => windows,
    autopilot: () => ({ stateOf: () => ({ on: false }) }),
    quitting: () => ({ isQuitting: () => false, request: vi.fn() })
  }
  const composed = composeContributions({ error: vi.fn() }, fake.port, parts as never, vi.fn())
  composed.tray.start()
  return { fake, ...composed }
}

describe('Tray nach dem Schalten einer Erweiterung (erweiterungen/07)', () => {
  it('eingeschaltet erscheint ihr Abschnitt, abgeschaltet verschwindet er, ohne weiteren Anlass', () => {
    const { fake, contributions } = setup()
    expect(fake.last()?.sections).toEqual([])

    const added = contributions.add('probe', { tray: () => ({ status: 'Probe · 1' }) })
    expect(fake.last()?.sections).toEqual([{ status: 'Probe · 1' }])

    added.dispose()
    expect(fake.last()?.sections).toEqual([])
  })
})
