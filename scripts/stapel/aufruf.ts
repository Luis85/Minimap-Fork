/** Liest den Aufruf von `npm run stapel`. */
import { parseArgs } from 'node:util'

const REPO = /^[\w.-]+\/[\w.-]+$/

/** Nummer der Wurzel, wahlweise der Fork eines Lieferanten; `undefined` heißt falscher Aufruf. */
export function aufrufAus(args: readonly string[]): { wurzel: number; fork?: string; json: boolean } | undefined {
  try {
    const { positionals, values } = parseArgs({
      args: [...args],
      allowPositionals: true,
      options: { fork: { type: 'string' }, json: { type: 'boolean', default: false } }
    })
    const wurzel = Number((positionals[0] ?? '').replace(/^#/, ''))
    const { fork, json } = values
    if (positionals.length !== 1 || !Number.isInteger(wurzel) || wurzel <= 0) return undefined
    if (fork !== undefined && !REPO.test(fork)) return undefined
    return { wurzel, json, ...(fork !== undefined && { fork }) }
  } catch {
    return undefined
  }
}
