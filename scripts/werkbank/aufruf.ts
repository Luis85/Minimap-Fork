/** Liest den Aufruf von `npm run werkbank`. */
import { parseArgs } from 'node:util'

/** Tickets als `<bereich>/<nn>`; `undefined` heißt falscher Aufruf. */
export function aufrufAus(args: readonly string[]): { ids: string[]; basis?: string; json: boolean } | undefined {
  try {
    const { positionals, values } = parseArgs({
      args: [...args],
      allowPositionals: true,
      options: { basis: { type: 'string' }, json: { type: 'boolean', default: false } }
    })
    if (!positionals.every((id) => /^[\w-]+\/\d+$/.test(id)) || values.basis?.startsWith('-')) return undefined
    return { ids: positionals, json: values.json, ...(values.basis !== undefined && { basis: values.basis }) }
  } catch {
    return undefined
  }
}
