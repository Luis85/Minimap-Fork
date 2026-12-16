// Die Spec-Dateien der ersten Stufe und ihre gemessenen Zeiten (tests/e2e/timings.json), für die Teilung nach Zeit
// in parallel.mjs und in `run.mjs --shard=<i>/<n>` (scripts/lib/e2e-plan.mjs).
import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { SPEC_SUFFIX } from '../../scripts/lib/e2e-plan.mjs'
import { parseTimings } from '../../scripts/lib/e2e-timings.mjs'

/**
 * Namen unter tests/e2e/fake/ und Sekunden je Datei, oder `undefined` für die Teilung nach Fällen: Mit
 * `MINIMAP_E2E_INBOX_BENCH=1` gehören auch Messungen unter `messen/` zur ersten Stufe, die keine Dateiliste kennt.
 * Fehlt timings.json, sind die Zeiten leer.
 * @returns {Promise<{ specs: string[], timings: Record<string, number> } | undefined>}
 */
export async function timedSpecs() {
  if (process.env.MINIMAP_E2E_INBOX_BENCH === '1') return undefined
  const specs = (await readdir(join(import.meta.dirname, 'fake'))).filter((name) => name.endsWith(SPEC_SUFFIX))
  const timings = await readFile(join(import.meta.dirname, 'timings.json'), 'utf8').then(
    (text) => parseTimings(JSON.parse(text)),
    () => ({})
  )
  return { specs, timings }
}
