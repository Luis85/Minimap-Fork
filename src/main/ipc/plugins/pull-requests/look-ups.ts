/**
 * Die Einträge des Fensters zu Pull Requests, hinter denen eine Operation steht (git/14, remote-control/530): Sie fragen ihre Operation am Tor, wie CLI und Agenten, und
 * behalten Kennung und Antwortform. Was am Fenster hängt, bleibt hier: Ohne Umgebung ist nichts zu holen, und einen Abruf
 * der Einzelheiten bricht das Fenster mit `cancel` ab, unter der Nummer, die es ihm gab.
 */
import type { WindowWorkflowRequest } from '../../../../shared/pr-actions'
import {
  pullRequestsClaim,
  pullRequestsInspect,
  pullRequestsLinkTickets,
  pullRequestsList,
  pullRequestsWorkflowLogs,
  pullRequestsWorkflowRuns
} from '../../../../shared/plugins/pull-requests/operations'
import type { ClaimTarget } from '../../../../shared/pull-request-claim'
import type { WindowConnection } from '../../../ports/connection'
import type { AgentOperationParts } from '../../routes/agent-operations'
import { askOperation } from '../../routes/gate-answers'
import { oneTold } from './ticket-links'

type Read = Extract<WindowWorkflowRequest, { op: 'list' | 'logs' }>

interface LookUpParts {
  operations: AgentOperationParts
  /** Ein Abruf dieses Fensters: Er endet mit ihm, mit `cancel` und mit der Erweiterung. */
  reading<T>(sender: WindowConnection, read: string, work: (signal: AbortSignal) => Promise<T>): Promise<T>
}

const absent = { reason: 'unavailable' } as const

export function pullRequestLookUps({ operations, reading }: LookUpParts) {
  const list = askOperation(operations, pullRequestsList)
  const inspect = askOperation(operations, pullRequestsInspect)
  const runs = askOperation(operations, pullRequestsWorkflowRuns)
  const logs = askOperation(operations, pullRequestsWorkflowLogs)
  const claim = askOperation(operations, pullRequestsClaim)
  const link = askOperation(operations, pullRequestsLinkTickets)
  const placed = (sender: WindowConnection) => operations.registry.environmentOf(sender) !== undefined

  return {
    async list(_: void, sender: WindowConnection) {
      if (!placed(sender)) return absent
      const answer = await list({}, sender)
      return 'reason' in answer ? answer : { value: answer }
    },
    async inspect({ id, call, local }: { id: string; call?: number; local?: boolean }, sender: WindowConnection) {
      if (!placed(sender)) return absent
      const input = { id, ...(local !== undefined && { local }) }
      return reading(sender, 'inspect ' + call, async (signal) => {
        try {
          const answer = await inspect(input, sender, signal)
          return 'reason' in answer ? answer : { value: answer }
        } catch (error) {
          // Kam der Abbruch, bevor der Handler begann, nennt das Tor keinen eigenen Grund.
          if (signal.aborted) return { reason: 'cancelled' } as const
          throw error
        }
      })
    },
    async workflows(input: Read, sender: WindowConnection) {
      if (!placed(sender)) return absent
      const { pr: id, head, login } = input
      const target = { id, head, ...(login !== undefined && { login }) }
      if (input.op === 'list') {
        const answer = await runs(target, sender)
        return 'reason' in answer ? answer : { value: { kind: 'runs' as const, ...answer } }
      }
      const answer = await logs({ ...target, run: input.run, attempt: input.attempt }, sender)
      return 'reason' in answer ? answer : { value: { kind: 'logs' as const, ...answer } }
    },
    async linkTickets({ id, ...order }: { id: string; link: string[]; unlink: string[] }, sender: WindowConnection) {
      if (!placed(sender)) return { reason: 'failed' } as const
      const answer = await link({ changes: [{ pull: id, ...order }] }, sender)
      return oneTold('reason' in answer ? undefined : answer.results[0])
    },
    async claim(input: ClaimTarget, sender: WindowConnection) {
      if (!placed(sender)) return absent
      const answer = await claim(input, sender)
      return 'reason' in answer ? answer : { value: answer.claim }
    }
  }
}
