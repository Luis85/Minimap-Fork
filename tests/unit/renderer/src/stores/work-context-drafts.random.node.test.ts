/**
 * Kein getippter Text geht verloren, und nichts Bestätigtes verschwindet wieder (native-agent-sessions/105), in zufälligen
 * Abläufen von zwei Fenstern bis zum echten Bestand. Mehr Abläufe: `ENTWUERFE_VON=30001 ENTWUERFE_BIS=36000 npx vitest run
 * --project renderer-node --testTimeout=600000` mit dieser Datei. Was Verwerfen verliert, steht in `LOST_BY_DISCARD`,
 * `LOST_BY_DISCARD_CLOSING` und `LOST_WHILE_CLOSING`; ein weiterer Startwert, der etwas verliert, macht den Test rot.
 */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import {
  LOST_BY_CLOSING_BEFORE,
  LOST_BY_DISCARD,
  LOST_BY_DISCARD_CLOSING,
  LOST_WHILE_CLOSING,
  randomDrafts,
  REMOVED_BEFORE
} from './work-context-drafts.random.testutil'

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

const from = Number(process.env['ENTWUERFE_VON'] ?? 1)
const to = Number(process.env['ENTWUERFE_BIS'] ?? 40)

type Seeds = readonly number[]
interface Row {
  name: string
  closes: boolean
  /** Verloren früher etwas und dürfen es nicht mehr. */
  fixed: Seeds
  /** Verlieren etwas durch Verwerfen, `late`: während das Fenster schließt. */
  known: Seeds
  late: Seeds
}
const rows: Row[] = [
  { name: 'offene Fenster', closes: false, fixed: REMOVED_BEFORE, known: LOST_BY_DISCARD, late: [] },
  {
    ...{ name: 'auch mit Schließen', closes: true, fixed: LOST_BY_CLOSING_BEFORE },
    ...{ known: LOST_BY_DISCARD_CLOSING, late: LOST_WHILE_CLOSING }
  }
]

it.each(rows)(
  'zufällige Abläufe verlieren nichts, außer in den bekannten durch Verwerfen: $name',
  async (row) => {
    const { closes, fixed, known, late } = row
    const seeds = [...fixed, ...known, ...late, ...Array.from({ length: to - from + 1 }, (_, at) => from + at)]
    const broken: unknown[] = []
    for (const seed of seeds) {
      const result = await randomDrafts(seed, closes)
      const { lost, removed, discarded, whileClosing, isStuck } = result
      const isExpected =
        discarded.length > 0 === known.includes(seed) && whileClosing.length > 0 === late.includes(seed)
      if (lost.length > 0 || removed.length > 0 || isStuck || !isExpected) broken.push({ seed, ...result })
    }
    expect(broken).toEqual([])
  },
  60_000
)
