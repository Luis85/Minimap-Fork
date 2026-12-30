/**
 * Die Handler von „Um eine Freigabe bitten“ (checks/11): Agenten bitten, sehen nach und ziehen zurück; der Mensch entscheidet
 * am Fenster (`callers: 'human'`) oder am gekoppelten Gerät (`callers: 'device'`, Recht in `../device-admission.ts`).
 */
import { hasHolder, holderOf, type AccessHolder, type HeldCaller } from '../../../shared/agent-api/caller'
import {
  remoteDecideGrant,
  workflowsDecideGrantRequest,
  workflowsRequestGrant,
  type remoteGrants,
  type workflowsListGrantRequests,
  type workflowsPendingGrantRequests,
  type workflowsWithdrawGrantRequest
} from '../../../shared/agent-api/operations/ask-for-a-grant'
import type { RunReason } from '../../../shared/contract/workflow-runs'
import { runRefusal } from '../../../shared/workflows/run-refusal'
import type { GrantRequests } from '../../ports/grant-requests'
import { callerScope, type OperationHandler } from '../gate'
import { needsHolder } from '../needs-holder'
import { askRuns, type RunCall, type WorkflowRunHandlerParts } from './ask-runs'

interface GrantRequestParts extends WorkflowRunHandlerParts {
  nameOf(holder: AccessHolder): string
}
type Deciding = { readonly reasons: (typeof remoteDecideGrant | typeof workflowsDecideGrantRequest)['reasons'] }

export function grantRequestHandlers({ services, nameOf }: GrantRequestParts) {
  const { ask } = askRuns({ services })
  const askerOf = (caller: HeldCaller) => ({ holder: holderOf(caller), name: nameOf(holderOf(caller)) })

  const pending = (call: RunCall) =>
    ask(call, async ({ requests }) => {
      const open = await requests.pending()
      return 'reason' in open ? open : { ok: true as const, value: { requests: open } }
    })

  const request = needsHolder<typeof workflowsRequestGrant>({
    scope: callerScope,
    run: (call) =>
      ask(call, async ({ requests }) => {
        const { reason, ...version } = call.input
        const made = await requests.ask(askerOf(call.caller), version, reason)
        if ('request' in made) return { ok: true, value: made }
        const own = made.reason
        if (own === 'granted' || own === 'declined' || own === 'too-many-requests') return { reason: own }
        return { reason: runRefusal(workflowsRequestGrant, own) }
      })
  })
  /** Der Mensch am Fenster bittet nicht; seine Liste ist leer. */
  const list: OperationHandler<typeof workflowsListGrantRequests> = {
    scope: callerScope,
    run: (call) =>
      ask(call, async ({ requests }) => {
        const own = hasHolder(call.caller) ? await requests.of(holderOf(call.caller)) : []
        return 'reason' in own ? own : { ok: true, value: { requests: own } }
      })
  }
  const withdraw = needsHolder<typeof workflowsWithdrawGrantRequest>({
    scope: callerScope,
    run: (call) =>
      ask(call, async ({ requests }) => {
        const done = requests.withdraw(holderOf(call.caller), call.input.request)
        return 'reason' in done ? done : { ok: true, value: call.input }
      })
  })
  const open: OperationHandler<typeof workflowsPendingGrantRequests> = { scope: callerScope, run: pending }
  const decide: OperationHandler<typeof workflowsDecideGrantRequest> = {
    scope: callerScope,
    run: (call) =>
      ask(call, async ({ requests }) => {
        const done = await requests.decide(call.input)
        if (!('reason' in done)) return { ok: true, value: {} }
        return { reason: refusal(workflowsDecideGrantRequest, done.reason) }
      })
  }
  const atDevice: OperationHandler<typeof remoteGrants> = { device: true, scope: callerScope, run: pending }
  const decideAtDevice: OperationHandler<typeof remoteDecideGrant> = {
    device: true,
    scope: callerScope,
    run: (call) =>
      ask(call, async ({ requests }) => {
        const { device, signal } = call
        const { request: id, seen, decision } = call.input
        // Zwischen Annahme und Entscheidung kann der Rechner das Recht entziehen.
        if (signal.aborted || !device || device.recheck() || device.current?.() === false)
          return { reason: 'access-revoked' }
        const done = await requests.decide({ request: id, seen, decision }, true)
        if (!('reason' in done)) return { ok: true, value: {} }
        return { reason: done.reason === 'incomplete' ? done.reason : refusal(remoteDecideGrant, done.reason) }
      })
  }
  return {
    'workflows.request-grant': request,
    'workflows.list-grant-requests': list,
    'workflows.withdraw-grant-request': withdraw,
    'workflows.pending-grant-requests': open,
    'workflows.decide-grant-request': decide,
    'remote.grants': atDevice,
    'remote.decide-grant': decideAtDevice
  } as const
}

type Refused = Extract<Awaited<ReturnType<GrantRequests['decide']>>, { reason: unknown }>['reason']
const refusal = (operation: Deciding, reason: Refused) =>
  reason === 'not-found' ? reason : runRefusal(operation, reason as RunReason)
