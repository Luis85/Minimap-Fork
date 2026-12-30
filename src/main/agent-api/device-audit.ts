/** Der Aufruf verlässt das Tor nur als Operation, Kopplung, Sessionkennung und Ergebniswort. */
import * as v from 'valibot'
import { DEVICE_OPERATIONS, type DeviceJournal } from '../ports/device-journal'
import type { DeviceTargets } from '../ports/device-gate'

const session = v.pipe(v.string(), v.uuid())
const target = v.object({ session })
const started = v.object({ row: v.object({ id: session }) })
function problem(answer: unknown) {
  return answer && typeof answer === 'object' && 'reason' in answer && typeof answer.reason === 'string'
    ? answer.reason
    : undefined
}

export function deviceAudit(
  journal: DeviceJournal | undefined,
  id: string | undefined,
  name: string,
  targets: DeviceTargets
) {
  if (!journal || !id) return
  const operation = DEVICE_OPERATIONS.find((key) => key === name)
  if (!operation) return
  let key: string | undefined
  let lapsed = false
  return {
    // Nach einer Vormerkung kann die Freigabe und damit auch die Zuordnung schon verschwunden sein.
    capture(input: unknown) {
      if (operation === 'sessions.start') return
      const entry = v.safeParse(target, input)
      if (entry.success) key = targets.sessionId?.(entry.output.session)
    },
    // Eine vorgemerkte Nachricht gilt schon als angenommen; verfällt sie danach, steht das als eigene Zeile da.
    expired() {
      if (lapsed) return
      lapsed = true
      journal.record(id, operation, key, 'expired')
    },
    finish(answer: object) {
      if (lapsed) return
      const result = 'value' in answer ? answer.value : undefined
      if (operation === 'sessions.start') {
        const created = v.safeParse(started, result)
        if (created.success) key = targets.sessionId?.(created.output.row.id)
      }
      journal.record(id, operation, key, problem(answer) ?? problem(result) ?? 'ok')
    }
  }
}
