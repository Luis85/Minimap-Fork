/** Nimmt die Antwort eines Geräts auf die Frage eines Agenten an (remote-control/431); vor dem Speichern gilt sein Recht noch einmal. */
import type { remoteAnswerQuestion } from '../../../shared/agent-api/operations/remote-answer-question'
import { callerScope, type OperationHandler } from '../gate'

export function answerQuestionHandler() {
  const answer: OperationHandler<typeof remoteAnswerQuestion> = {
    device: true,
    scope: callerScope,
    async run({ device, input, signal }) {
      const authorized = () => !signal.aborted && !device?.recheck() && (device?.current?.() ?? true)
      const done = (await device?.targets.answer?.(input, authorized, device.caller.id)) ?? { reason: 'gone' as const }
      return 'reason' in done ? { reason: done.reason } : { ok: true, value: done }
    }
  }
  return { 'remote.answer-question': answer }
}
