/**
 * Versucht ein Agent etwas, das nur der Mensch darf, steht es im Protokoll (checks/16): welche Operation und welche Art
 * Aufrufer, nie die Eingabe. Abgelehnt hat ihn schon das Tor.
 */
import type { Logger } from '../ports/logger'
import type { AgentApiGate } from './gate'

export function withHumanOnlyLog(gate: AgentApiGate, log: Pick<Logger, 'warn'> | undefined): AgentApiGate {
  if (!log) return gate
  return {
    ...gate,
    async answer(call) {
      const answer = await gate.answer(call)
      if ('reason' in answer && answer.reason === 'human-only')
        log.warn('agent-api.human-only', {
          called: call.operation,
          caller: 'kind' in call.caller ? call.caller.kind : call.caller.reason
        })
      return answer
    }
  }
}
