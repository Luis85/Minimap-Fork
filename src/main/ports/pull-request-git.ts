import type { WorkflowRequest, WorkflowReport } from '../../shared/pr-actions'
import type { HandoverMove, HandoverRefusal } from '../../shared/pull-request-handover'
import type { PrRemote } from '../../shared/pr-remote'
import type { SyncProblem } from '../../shared/pull-request-view'
import type { PrAction, PrInspection, PrReason, PullRequest } from '../../shared/pull-requests'

export type PrWrite = Extract<PrAction, { kind: 'push' | 'publish' | 'merge' }>
export type PrReply<T> = { value: T } | { reason: PrReason }
export type PullRefresh = { value: { items: PullRequest[]; login: string } } | { reason: SyncProblem }
/** Der Pull Request danach, wie GitHub ihn nennt. */
export type HandoverReply =
  | { value: PullRequest }
  | { reason: Exclude<HandoverRefusal, 'busy' | 'missing' | 'unpushed'> }
export interface HandoverOrder {
  number: number
  /** `check` ändert nichts und gelingt nur, solange der Autopilot auf eine Antwort wartet. */
  move: HandoverMove | 'check'
  /** Ob der frisch gelesene Stand die Übergabe erlaubt. */
  may(pr: PullRequest): boolean
}
export interface CommitFile {
  commit: string
  path: string
}
export interface PullRequestGit {
  workflows?(env: string, input: WorkflowRequest): Promise<PrReply<WorkflowReport>>
  interact?(env: string, pr: PullRequest, request: PrRemote): Promise<PrReply<PullRequest>>
  inspect(env: string, pr: PullRequest): Promise<PrReply<PrInspection>>
  sync(env: string): Promise<PrReply<{ items: PullRequest[]; login: string | null }>>
  /** Die offenen Pull Requests frisch von GitHub, ohne etwas zu ändern (`GitHubClient.refresh`). */
  refresh?(env: string, known: readonly PullRequest[]): Promise<PullRefresh>
  /** Texte aus Commits, die nur auf GitHub liegen können. */
  texts?(env: string, files: readonly CommitFile[]): Promise<(string | undefined)[] | undefined>
  /** Setzt oder entfernt die Labels der Übergabe (remote-control/23). */
  handOver?(env: string, order: HandoverOrder): Promise<HandoverReply>
  run(env: string, pr: PullRequest, action: PrWrite): Promise<PrReply<PullRequest>>
}
