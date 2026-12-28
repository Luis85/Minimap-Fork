/**
 * Kein getippter Text geht beim Schließen verloren (dateien/98), in zufälligen Abläufen. Mehr Abläufe:
 * `SCHLIESSEN_VON=1 SCHLIESSEN_BIS=20000 npx vitest run --project renderer-node` mit dieser Datei.
 */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { randomLeaving } from './leaving-files.random.testutil'

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

const from = Number(process.env['SCHLIESSEN_VON'] ?? 1)
const to = Number(process.env['SCHLIESSEN_BIS'] ?? 60)

it(
  'zufällige Abläufe verlieren beim Schließen nichts und hängen nie',
  { timeout: Math.max(60_000, (to - from) * 200) },
  async () => {
    const broken: unknown[] = []
    let left = 0
    for (let seed = from; seed <= to; seed++) {
      const result = await randomLeaving(seed)
      left += result.left
      if ([result.lost, result.overwritten, result.outdated].some(({ length }) => length > 0) || result.isStuck)
        broken.push({ seed, ...result })
    }
    expect(broken).toEqual([])
    // Sonst prüfte die Probe nichts.
    expect(left).toBeGreaterThan(to - from)
  }
)

// Zwei Wege zugleich: Einer sichert noch, der andere verwirft eine Datei von dessen Liste.
it.each([300_949, 300_989, 303_793, 305_099])('Startwert %i schreibt keinen verworfenen Text', async (seed) => {
  expect(await randomLeaving(seed)).toMatchObject({ lost: [], overwritten: [], outdated: [], isStuck: false })
})

it('derselbe Startwert ergibt denselben Ablauf', async () => {
  expect(await randomLeaving(7)).toEqual(await randomLeaving(7))
})
