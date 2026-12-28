/**
 * Die Handler der Aufzeichnung (remote-control/361): Sie reichen nur an die eine Aufzeichnung des Prozesses weiter
 * (`src/main/diagnostics/recording.ts`). Die Stufen prüft das Tor; ein Fenster brauchen sie nicht.
 */
import type {
  coreRecording,
  coreStartRecording,
  coreStopRecording
} from '../../../shared/agent-api/operations/record-performance'
import { callerScope, type OperationHandler } from '../gate'
import type { CoreHandlerParts } from './handlers'

export function recordingHandlers({ core: { recording } }: CoreHandlerParts) {
  const start: OperationHandler<typeof coreStartRecording> = {
    scope: callerScope,
    async run({ input }) {
      const value = recording.start(input.minutes)
      return value ? { ok: true, value } : { reason: 'already-recording' }
    }
  }
  const stop: OperationHandler<typeof coreStopRecording> = {
    scope: callerScope,
    async run() {
      const value = recording.stop()
      return value ? { ok: true, value } : { reason: 'no-recording' }
    }
  }
  const read: OperationHandler<typeof coreRecording> = {
    scope: callerScope,
    async run() {
      const value = recording.read()
      return value ? { ok: true, value } : { reason: 'no-recording' }
    }
  }
  return { 'core.start-recording': start, 'core.stop-recording': stop, 'core.recording': read } as const
}
