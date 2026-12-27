import * as v from 'valibot'
import { remoteStarted } from '../../shared/remote'

const created = v.object({ value: v.object({ row: v.object({ id: v.string() }) }) })
const refusal = v.object({ value: v.object({ reason: remoteStarted.options[1].entries.reason }) })
const start = v.object({ request: v.pipe(v.string(), v.uuid()) })

interface Group {
  pending: number
  next: number
  started: boolean
  refusal?: { index: number; reason: string }
}

/** Ein Erfolg steht sofort fest. Bei einer Ablehnung warten wir auf die anderen Antworten.
 * Die früheste fachliche Antwort zum Auftrag zählt vor einer am Tor abgewiesenen Nachfrage.
 * Von der Antwort bleibt nur das Ergebniswort, kein Branch oder Auftragstext. */
function outcome(group: Group, index: number, answer: object) {
  if (group.started) return
  if (v.is(created, answer)) {
    group.started = true
    return answer
  }
  const rejected = v.safeParse(refusal, answer)
  if (rejected.success && (!group.refusal || index < group.refusal.index))
    group.refusal = { index, reason: rejected.output.value.reason }
  if (group.pending) return
  return group.refusal ? { reason: group.refusal.reason } : answer
}

/** Auch nach einem neuen HTTPS-Aufruf gehört die Nachfrage zum selben Start.
 * Offene Starts verdrängt die Grenze nicht. */
export function deviceStartAudits() {
  const running = new Map<string, Group>()
  const finished = new Map<string, boolean>()
  return (device: string, input: unknown) => {
    const parsed = v.safeParse(start, input)
    if (!parsed.success) return
    const key = device + ':' + parsed.output.request
    const group = running.get(key) ?? { pending: 0, next: 0, started: false }
    running.set(key, group)
    group.pending++
    const index = group.next++
    return (answer: object) => {
      if (--group.pending === 0) running.delete(key)
      const result = outcome(group, index, answer)
      if (!result) return
      // Eine frühere Ablehnung verdeckt keinen später zugelassenen Start.
      if (finished.get(key) || (!group.started && finished.has(key))) return
      finished.set(key, group.started)
      if (finished.size > 512) finished.delete(finished.keys().next().value!)
      return result
    }
  }
}
