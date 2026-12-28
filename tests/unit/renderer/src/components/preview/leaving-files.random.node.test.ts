/**
 * Kein getippter Text geht beim Schließen verloren (dateien/98), in zufälligen Abläufen. Mehr Abläufe:
 * `SCHLIESSEN_VON=1 SCHLIESSEN_BIS=20000 npx vitest run --project renderer-node` mit dieser Datei.
 */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { randomLeaving, type RandomResult } from './leaving-files.random.testutil'

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

const from = Number(process.env['SCHLIESSEN_VON'] ?? 1)
const to = Number(process.env['SCHLIESSEN_BIS'] ?? 60)

/** Alles, was in keinem Ablauf vorkommen darf. */
const NONE = { lost: [], overwritten: [], outdated: [], returned: [], overtaken: [], isStuck: false }
function isBroken({ lost, overwritten, outdated, returned, overtaken, isStuck }: RandomResult): boolean {
  return isStuck || [lost, overwritten, outdated, returned, overtaken].some(({ length }) => length > 0)
}

it(
  'zufällige Abläufe verlieren beim Schließen nichts und hängen nie',
  { timeout: Math.max(60_000, (to - from) * 200) },
  async () => {
    const broken: unknown[] = []
    let left = 0
    for (let seed = from; seed <= to; seed++) {
      const result = await randomLeaving(seed)
      left += result.left
      if (isBroken(result)) broken.push({ seed, ...result })
    }
    expect(broken).toEqual([])
    // Sonst prüfte die Probe nichts.
    expect(left).toBeGreaterThan(to - from)
  }
)

// Zwei Wege zugleich: Einer sichert noch, der andere verwirft eine Datei von dessen Liste.
it.each([300_949, 300_989, 303_793, 305_099, 309_833])(
  'Startwert %i schreibt keinen verworfenen Text',
  async (seed) => {
    expect(await randomLeaving(seed)).toMatchObject(NONE)
  }
)

// Der Tab schloss nach „Verwerfen“, und die Datei ging wieder auf; die letzten drei schrieben ihn auch.
it.each([103, 199, 281, 379, 824])('Startwert %i bringt keinen verworfenen Text zurück', async (seed) => {
  expect(await randomLeaving(seed)).toMatchObject(NONE)
})

// Die Datei blieb nach „Verwerfen“ offen, und ein späterer Weg sicherte den Text still.
it.each([117, 170, 355])('Startwert %i sichert verworfenen Text nicht von selbst', async (seed) => {
  expect(await randomLeaving(seed)).toMatchObject(NONE)
})

// Zwei Wege fragen nach derselben Datei; die Antwort an den ersten erledigt die zweite Frage.
it.each([172, 275, 279])('Startwert %i zeigt keine überholte Rückfrage', async (seed) => {
  expect(await randomLeaving(seed)).toMatchObject(NONE)
})

it('derselbe Startwert ergibt denselben Ablauf', async () => {
  expect(await randomLeaving(7)).toEqual(await randomLeaving(7))
})
