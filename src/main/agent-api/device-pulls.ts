/** Die Handyansicht von git/14 gehört zur laufenden Erweiterung und gilt nur in einem offenen Projekt. */
import * as v from 'valibot'
import { pullRequestsList, pullRequestsInspect } from '../../shared/plugins/pull-requests/operations'
import { remotePullList, remotePullAnswer, remotePullSessions } from '../../shared/remote/pulls'
import type { OperationHandlers, AnyOperationHandler } from './operation-handler'
import type { DeviceView } from './device-views'
import { callerScope } from './caller-scope'

const project = v.pipe(v.string(), v.uuid())
export const inspection = v.strictObject({
  details: v.optional(remotePullAnswer),
  sessions: v.optional(remotePullSessions)
})
const operations = [
  { ...pullRequestsList, input: v.strictObject({ project }), output: remotePullList },
  { ...pullRequestsInspect, input: v.strictObject({ project, id: project }), output: inspection }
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
