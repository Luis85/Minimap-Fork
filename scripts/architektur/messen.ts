/** Misst die Kennzahlen mit dem installierten fallow. Schreibt nichts außer dessen Zwischenspeicher. */
import { execFile } from 'node:child_process'
import { createRequire } from 'node:module'
import { promisify } from 'node:util'
import { oder, type SystemLauf } from '../lib/system-lauf.ts'
import { kennzahlenAus, type Kennzahlen } from './kennzahlen.ts'

const run = promisify(execFile)
/** Ohne Zwischenspeicher braucht fallow hier rund 25 Sekunden, auf einem ausgelasteten Rechner deutlich mehr. */
const ZEIT_MS = 180_000

const lauf: SystemLauf = async (file, args) =>
  (await run(file, args, { timeout: ZEIT_MS, maxBuffer: 64 * 1024 * 1024 })).stdout

/** `undefined`: fallow oder Git antwortete nicht, oder der Bericht hat eine unbekannte Form. */
export async function messeKennzahlen(system: SystemLauf = lauf): Promise<Kennzahlen | undefined> {
  const fallow = createRequire(import.meta.url).resolve('fallow/bin/fallow')
  // `--top` begrenzt auch die Paare; es gibt rund 700.
  const args = [fallow, 'health', '--score', '--hotspots', '--top', '5000', '--format', 'json']
  const [json, commit] = await Promise.all([
    oder(system(process.execPath, args)),
    oder(system('git', ['rev-parse', 'HEAD']))
  ])
  return json === undefined || commit === undefined ? undefined : kennzahlenAus(json, commit.trim())
}
