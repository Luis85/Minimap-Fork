import * as v from 'valibot'

const created = v.object({ value: v.object({ row: v.object({ id: v.string() }) }) })
const start = v.object({ request: v.pipe(v.string(), v.uuid()) })

/** Auch nach einem neuen HTTPS-Aufruf gehört die Nachfrage zum selben Start.
 * Nur Kennungen bleiben im Speicher. Offene Starts verdrängt die Grenze nicht. */
export function deviceStartAudits() {
  const running = new Map<string, number>()
  const finished = new Map<string, boolean>()
  return (device: string, input: unknown) => {
    const parsed = v.safeParse(start, input)
    if (!parsed.success) return
    const key = device + ':' + parsed.output.request
    running.set(key, (running.get(key) ?? 0) + 1)
    return (answer: object) => {
      const remaining = running.get(key)! - 1
      if (remaining) running.set(key, remaining)
      else running.delete(key)
      // Eine abgewiesene Nachfrage darf weder den laufenden Start überholen
      // noch einen später mit demselben request zugelassenen Start verdecken.
      const started = v.is(created, answer)
      if (!('ok' in answer) && remaining) return false
      if (finished.get(key) || (!started && finished.has(key))) return false
      finished.set(key, started)
      if (finished.size > 512) finished.delete(finished.keys().next().value!)
      return true
    }
  }
}
