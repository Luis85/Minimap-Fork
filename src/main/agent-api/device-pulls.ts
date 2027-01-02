/** Die Handyansicht von git/14 gehört zur laufenden Erweiterung und gilt nur in einem offenen Projekt. */
import { deviceInputs } from '../../shared/agent-api/device-inputs'
import type { AgentOperation } from '../../shared/agent-api/define-operation'
import { remotePullList, remoteInspection } from '../../shared/remote/pulls'
import type { OperationHandler } from './operation-handler'
import type { DeviceView } from './device-views'
import { callerScope } from './caller-scope'

export function pullView(original: AgentOperation): DeviceView | undefined {
  if (original.kind === 'stream' || original.effect !== 'read' || original.access !== 'see') return
  const { id } = original
  if (id === 'pull-requests.list') {
    const operation = { ...original, id, input: deviceInputs[id], output: remotePullList } as const
    const handler = {
      scope: callerScope,
      async run({ input, device }) {
        const value = await device?.targets.pulls?.list(input.project, input)
        return value ? { ok: true, value } : { reason: 'outside-scope' }
      }
    } satisfies OperationHandler<typeof operation>
    return { operation, handler }
  }
  if (id === 'pull-requests.inspect') {
    const operation = { ...original, id, input: deviceInputs[id], output: remoteInspection } as const
    const handler = {
      scope: callerScope,
      async run({ input, device, signal }) {
        const { project, id: pull, ticket, part } = input
        const wanted = ticket === undefined ? part : { ticket }
        const value = await device?.targets.pulls?.inspect(project, pull, signal, wanted)
        if (!value) return { reason: 'missing' }
        if (!device?.caller.start && value.sessions) {
          const sessions = { ...value.sessions }
          delete sessions.startIn
          return { ok: true, value: { ...value, sessions } }
        }
        return { ok: true, value }
      }
    } satisfies OperationHandler<typeof operation>
    return { operation, handler }
  }
}
