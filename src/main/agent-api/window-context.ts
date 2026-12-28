/** Nur der Mensch am Fenster darf dem passenden Aufruf die lokale Terminalfunktion mitgeben (sessions/76). */
import type { Caller } from '../../shared/agent-api/caller'
import type { AgentOperation } from '../../shared/agent-api/define-operation'
import type { OperationRequest } from './operation-handler'

export type WindowContext = Pick<OperationRequest, 'windowTurn' | 'windowStart'>

export function windowContext(caller: Caller, operation: AgentOperation, call: WindowContext): WindowContext {
  if (caller.kind !== 'owner') return {}
  if (operation.id === 'sessions.send' && call.windowTurn) return { windowTurn: call.windowTurn }
  if (operation.id === 'sessions.start' && call.windowStart) return { windowStart: call.windowStart }
  return {}
}
