/**
 * Was die Git-Leiste eines Fensters liest (git/06, git/08): je Eintrag die Operation `git.*` am Tor, in der Antwortform,
 * die die Oberfläche kennt.
 */
import type * as v from 'valibot'
import type { AgentCall } from '../../../../../shared/agent-api/define-operation'
import { gitBar } from '../../../../../shared/contract/git-bar'
import { operationRequest } from '../../../../../shared/contract/operation-request'
import { Failed } from '../../../../../shared/failure'
import { GIT_BAR_REASONS, GIT_READ_REASONS, type GitBarReason } from '../../../../../shared/git/git-bar'
import {
  gitBranches,
  gitCompare,
  gitDiff,
  gitHistory,
  gitInspect,
  gitShowCommit,
  gitStashes,
  gitStashFiles,
  gitSyncInfo,
  gitWorkingState
} from '../../../../../shared/plugins/git/operations'
import type { WindowConnection } from '../../../../ports/connection'
import type { Disposable } from '../../../../ports/disposable'
import { askGate, type AgentOperationParts } from '../../../routes/agent-operations'
import type { AppRouter } from '../../../sender'

/** Der Grund in den Worten der Leiste; auf der Startseite `unknown`. */
function barReason(reason: string): GitBarReason {
  if (reason === 'no-environment') return 'unknown'
  const known = GIT_BAR_REASONS.find((one) => GIT_READ_REASONS[one] === reason)
  if (known) return known
  throw new Failed('unexpected', reason)
}

/** Fragt eine Operation am Tor; heraus kommt ihr Wert mit `ok` oder der Grund der Leiste. */
function asksGit<Op extends AgentCall>(operations: AgentOperationParts, operation: Op) {
  const ask = askGate<Op>(operations, operationRequest(operation))
  return async (input: v.InferOutput<Op['input']>, sender: WindowConnection) => {
    const answer = await ask(input, sender)
    if ('reason' in answer) return { ok: false as const, reason: barReason(answer.reason) }
    return { ok: true as const, ...(answer.value as v.InferOutput<Op['output']> & object) }
  }
}

export function routeGitBar(router: AppRouter, operations: AgentOperationParts): Disposable {
  const inspect = asksGit(operations, gitInspect)
  const diff = asksGit(operations, gitDiff)
  const workingState = asksGit(operations, gitWorkingState)
  const stashes = asksGit(operations, gitStashes)
  const syncInfo = asksGit(operations, gitSyncInfo)
  const branches = asksGit(operations, gitBranches)
  return router.area(gitBar, {
    compare: asksGit(operations, gitCompare),
    inspect: (query, sender) => inspect({ query }, sender),
    workingState: (_input, sender) => workingState({}, sender),
    history: asksGit(operations, gitHistory),
    commit: asksGit(operations, gitShowCommit),
    diff: (target, sender) => diff({ target }, sender),
    stashes: (_input, sender) => stashes({}, sender),
    stashFiles: asksGit(operations, gitStashFiles),
    syncInfo: (_input, sender) => syncInfo({}, sender),
    branches: (_input, sender) => branches({}, sender)
  })
}
