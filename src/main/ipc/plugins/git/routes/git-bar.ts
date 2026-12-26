/**
 * Was die Git-Leiste eines Fensters liest (git/06, git/08): je Eintrag die Operation `git.*` am Tor, in der Antwortform,
 * die die Oberfläche kennt.
 */
import type { AgentCall } from '../../../../../shared/agent-api/define-operation'
import { gitBar } from '../../../../../shared/contract/git-bar'
import { GIT_READ_REASONS } from '../../../../../shared/git/git-bar'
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
import type { Disposable } from '../../../../ports/disposable'
import type { AgentOperationParts } from '../../../routes/agent-operations'
import { askInWords } from '../../../routes/gate-answers'
import type { AppRouter } from '../../../sender'

/** Fragt eine Operation am Tor; heraus kommt ihr Wert mit `ok` oder der Grund der Leiste, auf der Startseite `unknown`. */
const asksGit = <Op extends AgentCall>(operations: AgentOperationParts, operation: Op) =>
  askInWords(operations, operation, GIT_READ_REASONS, 'unknown')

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
