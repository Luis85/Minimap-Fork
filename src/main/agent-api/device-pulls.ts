/** Die Handyansicht von git/14 gehört zur laufenden Erweiterung und gilt nur in einem offenen Projekt. */
import { deviceInputs } from '../../shared/agent-api/device-inputs'
import { pullRequestOperations } from '../../shared/plugins/contracts'
import { remotePullList, remoteInspection } from '../../shared/remote/pulls'
import type { OperationHandlers, AnyOperationHandler } from './operation-handler'
import type { DeviceView } from './device-views'
import { callerScope } from './caller-scope'

// Die Operationen der angemeldeten Erweiterung behalten ihre Kennungen und Gründe.
type PullOperation = (typeof pullRequestOperations)[number]
function registered<Id extends 'pull-requests.list' | 'pull-requests.inspect'>(id: Id) {
  const operation = pullRequestOperations.find((op): op is Extract<PullOperation, { id: Id }> => op.id === id)
  if (!operation) throw new Error(id)
  return operation
}
const operations = [
  { ...registered('pull-requests.list'), input: deviceInputs['pull-requests.list'], output: remotePullList },
  { ...registered('pull-requests.inspect'), input: deviceInputs['pull-requests.inspect'], output: remoteInspection }
] as const
const handlers: OperationHandlers<typeof operations> = {
  'pull-requests.list': {
    scope: callerScope,
    async run({ input, device }) {
      const value = await device?.targets.pulls?.list(input.project)
      return value ? { ok: true, value } : { reason: 'outside-scope' }
    }
  },
  'pull-requests.inspect': {
    scope: callerScope,
    async run({ input, device }) {
      const value = await device?.targets.pulls?.inspect(input.project, input.id)
      if (!value) return { reason: 'missing' }
      if (!device?.caller.start && value.sessions) {
        const sessions = { ...value.sessions }
        delete sessions.startIn
        return { ok: true, value: { ...value, sessions } }
      }
      return { ok: true, value }
    }
  }
}
export function pullView(id: string): DeviceView | undefined {
  const operation = operations.find((item) => item.id === id)
  if (operation) return { operation, handler: handlers[operation.id] as AnyOperationHandler }
}
