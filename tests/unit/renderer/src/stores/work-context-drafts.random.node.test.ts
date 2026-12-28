/**
 * Kein getippter Text geht verloren, und nichts Bestätigtes verschwindet wieder (native-agent-sessions/105, 118), in zufälligen
 * Abläufen von zwei Fenstern bis zum echten Bestand. Mehr Abläufe: `ENTWUERFE_VON=30001 ENTWUERFE_BIS=31000 npx vitest run
 * --project renderer-node` mit dieser Datei, je tausend etwa eine Minute; `ENTWUERFE_NUR=false`, `true` oder `abrupt` nimmt nur eine
 * Art. Verwerfen darf nur löschen, was das Fenster zeigte (118).
 */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import {
  LOST_BY_CLOSING_BEFORE,
  LOST_BY_DISCARD_BEFORE,
  LOST_BY_DISCARD_CLOSING_BEFORE,
  randomDrafts,
  REMOVED_BEFORE,
  type Leaving
} from './work-context-drafts.random.testutil'

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

const from = Number(process.env['ENTWUERFE_VON'] ?? 1)
const to = Number(process.env['ENTWUERFE_BIS'] ?? 40)

interface Row {
  name: string
  closes: Leaving
  /** Verloren früher etwas und dürfen es nicht mehr. */
  fixed: readonly number[]
}
const rows: Row[] = [
  { name: 'offene Fenster', closes: false, fixed: [...REMOVED_BEFORE, ...LOST_BY_DISCARD_BEFORE] },
  {
    ...{ name: 'auch mit Schließen', closes: true },
    fixed: [...LOST_BY_CLOSING_BEFORE, ...LOST_BY_DISCARD_CLOSING_BEFORE]
  },
  { name: 'auch mit dem Ende der Seite ohne Rückfrage', closes: 'abrupt', fixed: [] }
]
const only = process.env['ENTWUERFE_NUR']

it.each(only ? rows.filter(({ closes }) => String(closes) === only) : rows)(
  'zufällige Abläufe verlieren nichts, was kein Fenster verwarf, das es zeigte: $name',
  async ({ closes, fixed }) => {
    const seeds = [...fixed, ...Array.from({ length: to - from + 1 }, (_, at) => from + at)]
    const broken: unknown[] = []
    for (const seed of seeds) {
      const result = await randomDrafts(seed, closes)
      if (result.lost.length > 0 || result.removed.length > 0 || result.isStuck) broken.push({ seed, ...result })
    }
    expect(broken).toEqual([])
  },
  Math.max(60_000, (to - from + 1) * 200)
)
