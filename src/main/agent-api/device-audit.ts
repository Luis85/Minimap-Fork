/** Der Aufruf verlässt das Tor nur als Operation, Kopplung, Sessionkennung und Ergebniswort. */
import * as v from 'valibot'
import { DEVICE_OPERATIONS, type DeviceJournal } from '../ports/device-journal'
import type { DeviceTargets } from './device-admission'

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
  journal.seen(id)
  const operation = DEVICE_OPERATIONS.find((key) => key === name)
  if (!operation) return
  let expired = false
  return {
    expired() {
      expired = true
    },
    finish(input: unknown, answer: object) {
      const result = 'value' in answer ? answer.value : undefined
      const entry = v.safeParse(target, input)
      const created = operation === 'sessions.start' ? v.safeParse(started, result) : undefined
      const key = created?.success
        ? created.output.row.id
        : operation !== 'sessions.start' && entry.success && targets.session(entry.output.session)
          ? entry.output.session
          : undefined
      journal.record(id, operation, key, expired ? 'expired' : (problem(answer) ?? problem(result) ?? 'ok'))
    }
  }
}
