/** Geräte kennen die Fassung der Handyseite. Eine Laufkennung brauchen nur Antwort und Unterbrechung. */
import * as v from 'valibot'
import {
  sessionsSend,
  sessionsSteer,
  sessionsInterrupt,
  sessionsAnswer
} from '../../../shared/agent-api/operations/native-turns'
import { deviceInputs } from '../../../shared/agent-api/device-inputs'
import { remoteRefused, type RemoteReceipt } from '../../../shared/remote'
import type { DeviceMessage } from '../../ports/device-orders'
import { callerScope, type OperationHandlers } from '../gate'
import type { DevicePass } from '../device-entrance'

/** Was sich nicht als Grund des Tors sagen lässt, reist als Wert; der Client des Geräts liest beides wieder als eines. */
const output = v.union([v.strictObject({}), v.strictObject(remoteRefused.entries)])
export const deviceWriteOperations = [
  { ...sessionsSend, input: deviceInputs['sessions.send'], output },
  { ...sessionsSteer, input: deviceInputs['sessions.steer'], output },
  { ...sessionsInterrupt, input: deviceInputs['sessions.interrupt'], output },
  { ...sessionsAnswer, input: deviceInputs['sessions.answer'], output }
] as const

const refusal = {
  gone: 'not-found',
  closed: 'no-window',
  changed: 'stale',
  busy: 'session-busy',
  unsuited: 'unsupported',
  command: 'unsupported',
  failed: 'operation-failed'
} as const

function result(receipt: RemoteReceipt) {
  if (!('reason' in receipt)) return { ok: true as const, value: {} }
  const { reason } = receipt
  if (receipt.referenceCount !== undefined) return { ok: true as const, value: receipt }
  return Object.hasOwn(refusal, reason)
    ? { reason: refusal[reason as keyof typeof refusal] }
    : { ok: true as const, value: receipt }
}
const missing = { reason: 'not-found' } as const
function select(pass: DevicePass | undefined, id: string, signal: AbortSignal) {
  if (!pass) return
  const valid = () => !signal.aborted && !pass.recheck() && (pass.current?.() ?? true)
  if (!valid()) return
  return pass.targets.writer?.(id, valid, {
    id: pass.caller.id,
    valid: () => !signal.aborted && !pass.recheck('delivery'),
    approves: () => pass.controls(),
    expired: () => pass.expired?.(id)
  })
}
type Sent = v.InferOutput<(typeof deviceInputs)['sessions.send']>
function messageOf({ request, images, files, mentions }: Sent, pass: DevicePass | undefined): DeviceMessage {
  const attached = (images || files || mentions) && { ...(images && { images }), files, mentions }
  return { request, attached, mayStart: () => !!pass?.starts() }
}
const atDevice = { device: true, scope: callerScope } as const
export const deviceWriteHandlers: OperationHandlers<typeof deviceWriteOperations> = {
  'sessions.send': {
    ...atDevice,
    async run({ device, input, signal }) {
      const chat = select(device, input.session, signal)
      return chat ? result(await chat.send(input.prompt, input.sequence, messageOf(input, device))) : missing
    }
  },
  'sessions.steer': {
    ...atDevice,
    async run({ device, input, signal }) {
      const chat = select(device, input.session, signal)
      return chat ? result(await chat.steer(input.prompt, input.sequence, messageOf(input, device))) : missing
    }
  },
  'sessions.interrupt': {
    ...atDevice,
    async run({ device, input, signal }) {
      if (input.action.decision !== 'interrupt') return { reason: 'invalid-input' }
      const chat = select(device, input.session, signal)
      return chat ? result(await chat.act(input.action)) : missing
    }
  },
  'sessions.answer': {
    ...atDevice,
    async run({ device, input, signal }) {
      const { decision } = input.action
      if (decision === 'interrupt' || decision === 'type' || decision === 'key') return { reason: 'invalid-input' }
      const chat = select(device, input.session, signal)
      return chat ? result(await chat.act(input.action)) : missing
    }
  }
}
