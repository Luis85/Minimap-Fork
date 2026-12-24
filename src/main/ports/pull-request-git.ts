import type { WorkflowRequest, WorkflowReport } from '../../shared/pr-actions'
import type { PrRemote } from '../../shared/pr-remote'
import type { ClaimRemote, ClaimReply } from './pull-request-claims'
import type { KnownPulls, PullsReply } from './pull-request-watch'
import type { PrAction, PrInspection, PrReason, PullRequest } from '../../shared/pull-requests'

export type PrWrite = Extract<PrAction, { kind: 'push' | 'publish' | 'merge' }>
export type PrReply<T> = { value: T } | { reason: PrReason }
export interface PullRequestGit {
  workflows?(env: string, input: WorkflowRequest): Promise<PrReply<WorkflowReport>>
  interact?(env: string, pr: PullRequest, request: PrRemote): Promise<PrReply<PullRequest>>
  inspect(env: string, pr: PullRequest): Promise<PrReply<PrInspection>>
  sync(env: string): Promise<PrReply<{ items: PullRequest[]; login: string | null }>>
  /** Der Stand für die Ereignisse (workflows/71); `known` eines anderen Repositorys gilt nicht. */
  watched(env: string, known?: KnownPulls): Promise<PullsReply>
  /** Der Zugang zu den Ansprüchen im Repository der Umgebung (workflows/85). */
  claims(env: string): Promise<ClaimReply<ClaimRemote>>
  run(env: string, pr: PullRequest, action: PrWrite): Promise<PrReply<PullRequest>>
}
