import type { WorkflowRequest, WorkflowReport } from '../../shared/pr-actions'
import type { PrPlatform } from '../../shared/pr-platform'
import type { PrRemote } from '../../shared/pr-remote'
import type { PrAction, PrInspection, PrReason, PullRequest } from '../../shared/pull-requests'
import type { PullRequestPlatform } from './pull-request-platform'

/** Welcher PR auf welcher Plattform. */
type PlatformRef = Pick<PrPlatform, 'kind' | 'repository' | 'number'>

export type PrWrite = Extract<PrAction, { kind: 'push' | 'publish' | 'merge' }>
export type PrReply<T> = { value: T } | { reason: PrReason }
export interface PullRequestGit {
  workflows?(env: string, input: WorkflowRequest): Promise<PrReply<WorkflowReport>>
  interact?(env: string, pr: PullRequest, request: PrRemote): Promise<PrReply<PullRequest>>
  /** `signal` beendet auch das Programm der Plattform. */
  inspect(env: string, pr: PullRequest, signal?: AbortSignal): Promise<PrReply<PrInspection>>
  /** `linked`: gekoppelte PRs; was in der Liste fehlt und zum Repository aus `origin` gehört, liest er einzeln nach. */
  sync(
    env: string,
    signal?: AbortSignal,
    linked?: readonly PlatformRef[]
  ): Promise<PrReply<{ items: PullRequest[]; login: string | null }>>
  /** Der Vergleich nur aus lokalen Commits, ohne die Plattform zu fragen. */
  local?(env: string, pr: PullRequest): Promise<PrReply<PrInspection>>
  /** Holt die Commits eines PRs mit Git, ohne einen Branch zu ändern. */
  fetchCommits?(env: string, pr: PullRequest): Promise<PrReply<true>>
  /** Die Plattform, zu der `origin` gehört. */
  platform?(env: string): Promise<PrPlatform['kind'] | undefined>
  /** Dieselben Vorgänge, dazu mit einer weiteren Plattform; welche gilt, entscheidet `origin`. */
  withPlatform?(other: (env: string) => PullRequestPlatform): PullRequestGit
  run(env: string, pr: PullRequest, action: PrWrite): Promise<PrReply<PullRequest>>
}
