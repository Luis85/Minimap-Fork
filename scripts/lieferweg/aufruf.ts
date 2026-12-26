/** Liest den Aufruf von `npm run lieferweg`. */
import { parseArgs } from 'node:util'

/** Nummer und, bei einer Adresse, das Repository. */
function zielAus(ziel: string): { nummer: number; repo: string | undefined } {
  const url = /^https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/pull\/(\d+)/.exec(ziel)
  return { nummer: Number(url?.[2] ?? ziel.replace(/^#/, '')), repo: url?.[1] }
}

const istNummer = (nummer: number): boolean => Number.isInteger(nummer) && nummer > 0
const istRepo = (repo: string | undefined): boolean => repo === undefined || /^[\w.-]+\/[\w.-]+$/.test(repo)

/** Nummer, `#Nummer` oder Adresse des Pull Requests; `undefined` heißt falscher Aufruf. */
export function aufrufAus(args: readonly string[]): { nummer: number; repo?: string; json: boolean } | undefined {
  try {
    const { positionals, values } = parseArgs({
      args: [...args],
      allowPositionals: true,
      options: { repo: { type: 'string' }, json: { type: 'boolean', default: false } }
    })
    const ziel = zielAus(positionals[0] ?? '')
    const { json, repo = ziel.repo } = values
    if (positionals.length !== 1 || !istNummer(ziel.nummer) || !istRepo(repo)) return undefined
    return { nummer: ziel.nummer, json, ...(repo !== undefined && { repo }) }
  } catch {
    return undefined
  }
}
