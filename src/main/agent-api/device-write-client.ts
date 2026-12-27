import type { RemoteChat } from '../ports/remote-control'
import type { RemoteReceipt } from '../../shared/remote'
import type { DeviceConnection } from '../ports/device-gate'
import { terminalClient } from './device-terminal-client'

export function writeClient(
  gate: DeviceConnection | undefined,
  operation: (id: string) => 'remote.input' | 'sessions.send' | 'sessions.steer'
): Pick<RemoteChat, 'act' | 'send'> {
  async function submit(
    name: string,
    input: object,
    authorized: () => boolean,
    expired?: () => void
  ): Promise<RemoteReceipt> {
    if (!gate) return { reason: 'gone' }
    const reply = await gate.call(name, input, {
      deviceCurrent: authorized,
      ...(expired && { deviceExpired: expired })
    })
    if (!('reason' in reply)) return { value: true }
    switch (reply.reason) {
      case 'no-window':
        return { reason: 'closed' }
      case 'stale':
      case 'wrong-request':
      case 'wrong-run':
      case 'expired':
        return { reason: 'changed' }
      case 'session-busy':
      case 'folder-busy':
      case 'rate-limited':
        return { reason: 'busy' }
      case 'unsupported':
      case 'permission-required':
        return { reason: 'unsuited' }
      case 'not-found':
      case 'outside-scope':
      case 'no-caller':
      case 'access-revoked':
      case 'no-access':
        return { reason: 'gone' }
      default:
        return { reason: 'failed' }
    }
  }
  return {
    send(session, prompt, sequence, authorized = () => true, expired) {
      const name = operation(session)
      return name === 'remote.input'
        ? terminalClient(gate, session, authorized).send(prompt, sequence)
        : submit(name, { session, prompt, sequence }, authorized, expired)
    },
    act(action, authorized) {
      if (action.decision === 'key' || action.decision === 'type')
        return terminalClient(gate, action.id, authorized).act(action)
      return submit(
        action.decision === 'interrupt' ? 'sessions.interrupt' : 'sessions.answer',
        { session: action.id, action },
        authorized
      )
    }
  }
}
