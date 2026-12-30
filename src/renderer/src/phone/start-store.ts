/**
 * Der Start, der gerade läuft oder dessen Ausgang offen ist (remote-control/296). Im `localStorage`: iOS beendet die App
 * auf dem Homescreen, sobald man sie verlässt, und der `sessionStorage` ist dann leer. Mit dem Zugang verschwindet er.
 */
import * as v from 'valibot'
import { MESSAGE_LIMIT } from '../../../shared/remote'

const keptStart = v.object({
  request: v.pipe(v.string(), v.uuid()),
  /** Das Formular, aus dem er kam; dort steht sein Text wieder, wenn nichts daraus wird. */
  form: v.string(),
  prompt: v.pipe(v.string(), v.maxLength(MESSAGE_LIMIT)),
  /** Fingerabdruck des ganzen Auftrags, ohne Inhalte; fehlt bei einem Start von vor remote-control/449. */
  print: v.optional(v.string())
})
export type KeptStart = v.InferOutput<typeof keptStart>

const KEY = 'minimap-start'

export function storedStart(): KeptStart | undefined {
  try {
    const read = v.safeParse(keptStart, JSON.parse(localStorage.getItem(KEY) ?? ''))
    return read.success ? read.output : undefined
  } catch {
    return undefined
  }
}

/** Ohne `value` vergisst das Gerät ihn. */
export function storeStart(value?: KeptStart): void {
  try {
    if (value) localStorage.setItem(KEY, JSON.stringify(value))
    else localStorage.removeItem(KEY)
  } catch {
    // Behält der Browser nichts, steht ein begonnener Chat nach dem Neuladen erst in der Liste, wenn er läuft.
  }
}
