import type { WorkflowRequest, WorkflowReport } from '../../shared/pr-actions'
import type { PrRemote } from '../../shared/pr-remote'
import type { PrAction, PrInspection, PrReason, PullRequest } from '../../shared/pull-requests'

export type PrWrite = Extract<PrAction, { kind: 'push' | 'publish' | 'merge' }>
export type PrReply<T> = { value: T } | { reason: PrReason }
export interface PullRequestGit {
  workflows?(env: string, input: WorkflowRequest): Promise<PrReply<WorkflowReport>>
  interact?(env: string, pr: PullRequest, request: PrRemote): Promise<PrReply<PullRequest>>
  /** `signal` beendet auch das Programm der Plattform. */
  inspect(env: string, pr: PullRequest, signal?: AbortSignal): Promise<PrReply<PrInspection>>
  sync(env: string, signal?: AbortSignal): Promise<PrReply<{ items: PullRequest[]; login: string | null }>>
  run(env: string, pr: PullRequest, action: PrWrite): Promise<PrReply<PullRequest>>
}
