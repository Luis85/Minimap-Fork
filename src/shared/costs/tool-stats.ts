/** Lokale Messwerte je Kalendertag und Werkzeug (kosten/26). Fehlende Ergebnisse und Laufzeiten bleiben offen. */
import * as v from 'valibot'
import { sessionIdSchema } from '../brands'

const total = v.pipe(v.number(), v.safeInteger(), v.minValue(0))
const identifier = v.pipe(v.string(), v.regex(/^[a-zA-Z0-9_][a-zA-Z0-9_.-]{0,255}$/))

/** Nur Bezeichner. Pfade, Befehle und die Argumente eines Werkzeugaufrufs sind keine Namen. */
export function safeToolName(raw: string): string {
  return v.is(identifier, raw) ? raw : 'unknown'
}

export const toolStatSchema = v.object({
  day: v.pipe(v.string(), v.regex(/^(?:[0-9]{4}-[0-9]{2}-[0-9]{2})?$/)),
  name: identifier,
  calls: total,
  failed: total,
  succeeded: total,
  timed: total,
  durationMs: total
})

export type ToolStat = v.InferOutput<typeof toolStatSchema>

export const toolSessionStatSchema = v.object({
  ...toolStatSchema.entries,
  sessionId: sessionIdSchema,
  provider: identifier
})

export type ToolSessionStat = v.InferOutput<typeof toolSessionStatSchema>

/** Innerhalb einer Session zählen die einzelnen Aufrufe, auch bei unterschiedlich großen Teilsummen. */
export function mergeToolStats(rows: readonly ToolStat[]): ToolStat[] {
  const sums = new Map<string, ToolStat>()
  for (const row of rows) {
    const key = row.day + ':' + row.name
    const sum = sums.get(key)
    if (!sum) sums.set(key, { ...row })
    else {
      sum.calls += row.calls
      sum.failed += row.failed
      sum.succeeded += row.succeeded
      sum.timed += row.timed
      sum.durationMs += row.durationMs
    }
  }
  return [...sums.values()]
}
