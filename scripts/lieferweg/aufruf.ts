/** Liest den Aufruf von `npm run lieferweg`. */
import { parseArgs } from 'node:util'

/** Nummer, `#Nummer` oder Adresse des Pull Requests; `undefined` heißt falscher Aufruf. */
export function aufrufAus(args: readonly string[]): { nummer: number; repo?: string; json: boolean } | undefined {
  try {
    const { positionals, values } = parseArgs({
      args: [...args],
      allowPositionals: true,
      options: { repo: { type: 'string' }, json: { type: 'boolean', default: false } }
    })
    const [ziel = ''] = positionals
    const url = /^https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/pull\/(\d+)/.exec(ziel)
    const nummer = Number(url?.[2] ?? ziel.replace(/^#/, ''))
    const { json, repo = url?.[1] } = values
    if (positionals.length !== 1 || !Number.isInteger(nummer) || nummer < 1) return undefined
    if (repo !== undefined && !/^[\w.-]+\/[\w.-]+$/.test(repo)) return undefined
    return { nummer, json, ...(repo !== undefined && { repo }) }
  } catch {
    return undefined
  }
}
