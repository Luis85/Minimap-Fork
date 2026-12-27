/** Geräte kennen die Fassung der Handyseite. Eine Laufkennung brauchen nur Antwort und Unterbrechung. */
import * as v from 'valibot'
import {
  sessionsSend,
  sessionsSteer,
  sessionsInterrupt,
  sessionsAnswer
} from '../../../shared/agent-api/operations/native-turns'
import { sessionIdSchema } from '../../../shared/brands'
import { remoteAction, remoteCommand, type RemoteReceipt } from '../../../shared/remote'
import { callerScope, type OperationHandlers } from '../gate'
import type { DevicePass } from '../device-entrance'

const session = sessionIdSchema
const { sequence, prompt } = remoteCommand.entries
const message = v.strictObject({ session, sequence, prompt })
const action = v.pipe(
  v.strictObject({ session, action: remoteAction }),
  v.check((input) => input.action.id === input.session)
)
const output = v.strictObject({})
export const deviceWriteOperations = [
  { ...sessionsSend, input: message, output },
  { ...sessionsSteer, input: message, output },
  { ...sessionsInterrupt, input: action, output },
  { ...sessionsAnswer, input: action, output }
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
  return 'reason' in receipt ? { reason: refusal[receipt.reason] } : { ok: true as const, value: {} }
}
const missing = { reason: 'not-found' } as const
function select(pass: DevicePass | undefined, id: string) {
  if (!pass) return
  const valid = () => !pass.recheck() && (pass.current?.() ?? true)
  if (!valid()) return
  return pass.targets.writer?.(id, valid, { id: pass.caller.id, valid: pass.paired, expired: () => pass.expired?.(id) })
}
const atDevice = { device: true, scope: callerScope } as const
export const deviceWriteHandlers: OperationHandlers<typeof deviceWriteOperations> = {
  'sessions.send': {
    ...atDevice,
    async run({ device, input }) {
      const chat = select(device, input.session)
      return chat ? result(await chat.send(input.prompt, input.sequence)) : missing
    }
  },
  'sessions.steer': {
    ...atDevice,
    async run({ device, input }) {
      const chat = select(device, input.session)
      return chat ? result(await chat.steer(input.prompt, input.sequence)) : missing
    }
  },
  'sessions.interrupt': {
    ...atDevice,
    async run({ device, input }) {
      if (input.action.decision !== 'interrupt') return { reason: 'invalid-input' }
      const chat = select(device, input.session)
      return chat ? result(await chat.act(input.action)) : missing
    }
  },
  'sessions.answer': {
    ...atDevice,
    async run({ device, input }) {
      const { decision } = input.action
      if (decision === 'interrupt' || decision === 'type' || decision === 'key') return { reason: 'invalid-input' }
      const chat = select(device, input.session)
      return chat ? result(await chat.act(input.action)) : missing
    }
  }
}
