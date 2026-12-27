/**
 * Kein getippter Text geht verloren, und nichts Bestätigtes verschwindet wieder (native-agent-sessions/105), in zufälligen
 * Abläufen von zwei Fenstern bis zum echten Bestand. Mehr Abläufe: `ENTWUERFE_VON=30001 ENTWUERFE_BIS=36000 npx vitest run
 * --project renderer-node --testTimeout=600000` mit dieser Datei. Was Verwerfen verliert, steht in `LOST_BY_DISCARD`; ein weiterer Startwert, der etwas verliert, macht den Test rot.
 */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { LOST_BY_DISCARD, randomDrafts, REMOVED_BEFORE } from './work-context-drafts.random.testutil'

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

const from = Number(process.env['ENTWUERFE_VON'] ?? 1)
const to = Number(process.env['ENTWUERFE_BIS'] ?? 60)

it('zufällige Abläufe verlieren nichts, außer in den bekannten durch Verwerfen', { timeout: 60_000 }, async () => {
  const seeds = [...REMOVED_BEFORE, ...LOST_BY_DISCARD, ...Array.from({ length: to - from + 1 }, (_, at) => from + at)]
  const broken: unknown[] = []
  for (const seed of seeds) {
    const { trail, lost, removed, discarded, isStuck } = await randomDrafts(seed)
    const isKnown = LOST_BY_DISCARD.some((known) => known === seed)
    if (lost.length > 0 || removed.length > 0 || isStuck || discarded.length > 0 !== isKnown)
      broken.push({ seed, lost, removed, discarded, isStuck, trail })
  }
  expect(broken).toEqual([])
})
