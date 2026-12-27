/**
 * Kein getippter Text geht verloren, und nichts Bestätigtes verschwindet wieder (native-agent-sessions/105), in zufälligen
 * Abläufen von zwei Fenstern bis zum echten Bestand. Mehr Abläufe: `ENTWUERFE_VON=30001 ENTWUERFE_BIS=36000 npx vitest run
 * --project renderer-node --testTimeout=600000` mit dieser Datei. Was Verwerfen verliert, steht in `LOST_BY_DISCARD`.
 */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { LOST_BY_DISCARD, randomDrafts, REMOVED_BEFORE } from './work-context-drafts.random.testutil'

vi.mock('@src/main/adapters/sqlite/work-context-worker?modulePath', () => ({ default: '' }))

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

const from = Number(process.env['ENTWUERFE_VON'] ?? 1)
const to = Number(process.env['ENTWUERFE_BIS'] ?? 60)

it('zufällige Abläufe verlieren nichts, außer durch Verwerfen', { timeout: 60_000 }, async () => {
  const seeds = [...REMOVED_BEFORE, ...LOST_BY_DISCARD, ...Array.from({ length: to - from + 1 }, (_, at) => from + at)]
  const broken: unknown[] = []
  for (const seed of seeds) {
    const { trail, lost, removed, isStuck } = await randomDrafts(seed)
    if (lost.length > 0 || removed.length > 0 || isStuck) broken.push({ seed, lost, removed, isStuck, trail })
  }
  expect(broken).toEqual([])
})
