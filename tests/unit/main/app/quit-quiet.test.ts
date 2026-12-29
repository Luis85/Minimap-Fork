/** Wann das Beenden nichts zu fragen hat (`nothingToAsk`): auch eine Umgebung ohne Fenster zählt (agenten-zugriff/47). */
import { expect, it } from 'vitest'
import { nothingToAsk } from '@src/main/app/quit-flow'

it.each([
  ['keine Umgebung', [], true],
  ['eine offene, auch ohne Fenster', ['/u'], false]
])('%s', (_what, open, quiet) => {
  const parts = {
    openEnvironments: () => open,
    hasProtectedPage: () => false,
    terminals: { anyStopping: () => false },
    contributions: { running: () => 0 },
    nativeSessions: { outstanding: () => false, runningCount: () => 0 }
  }
  expect(nothingToAsk(parts)()).toBe(quiet)
})

it('hält das Beenden ohne Umgebung nur während der geschützten Eingabe an', () => {
  let editing = true
  const quiet = nothingToAsk({
    openEnvironments: () => [],
    hasProtectedPage: () => editing,
    terminals: { anyStopping: () => false },
    contributions: { running: () => 0 },
    nativeSessions: { outstanding: () => false, runningCount: () => 0 }
  })
  expect(quiet()).toBe(false)
  editing = false
  expect(quiet()).toBe(true)
})
