import type { WorkflowRequest, WorkflowReport } from '../../shared/pr-actions'
import type { PrRemote } from '../../shared/pr-remote'
import type { PrInspection, PullRequest } from '../../shared/pull-requests'
import type { GitPublishRequest, GitPublishStatus, GitPublishOutcome } from '../../shared/sessions/native-git'
import type { CommitFile, HandoverOrder, HandoverReply, PrReply, PrWrite, PullRefresh } from './pull-request-git'
import type { HandedPullsRemote } from './handed-pulls'
import type { IdeaPulls } from './idea-publish'
import type { NativeReply } from './native-agent-provider'

/**
 * Ein Zugang für GitHub im Hauptprozess. Die Aufrufer kennen die fachlichen Entscheidungen,
 * weder Programmaufrufe noch Rohantworten. Lokale Git-Prüfungen bleiben beim Git-Adapter.
 */
export interface GitHubClient {
  /** Der Draft-PR einer Idee (remote-control/22). */
  ideas?: IdeaPulls
  /** Übergebene Pull Requests für den Autopiloten (remote-control/24). */
  handed?: HandedPullsRemote
  workflows?(repository: string, input: WorkflowRequest): Promise<PrReply<WorkflowReport>>
  login(): Promise<string | undefined>
  remotePulls(url: string, base: string): Promise<Map<string, string>>
  nativeAction(
    status: GitPublishStatus,
    input: Extract<GitPublishRequest, { action: 'create' | 'feedback' }>,
    baseHash?: string,
    allowed?: () => boolean
  ): Promise<NativeReply<GitPublishOutcome>>
  list(repository: string): Promise<PrReply<{ items: PullRequest[]; login: string | null }>>
  /** Wie `list`, aber nur die offenen; was in `known` offen war und fehlt, wird einzeln nachgelesen. */
  refresh?(repository: string, known: readonly PullRequest[]): Promise<PullRefresh>
  /** Der Text je Datei an ihrem Commit; ohne diese Datei `undefined`, ohne Antwort gar nichts. */
  texts?(repository: string, files: readonly CommitFile[]): Promise<(string | undefined)[] | undefined>
  /** Übergibt einen Draft-PR dem Autopiloten oder nimmt das zurück (remote-control/23). */
  handOver?(repository: string, order: HandoverOrder): Promise<HandoverReply>
  inspect(repository: string, pr: PullRequest, local?: PrInspection): Promise<PrReply<PrInspection>>
  publish(repository: string, pr: PullRequest, action: PrWrite): Promise<PrReply<PullRequest>>
  merge(repository: string, pr: PullRequest, action: PrWrite): Promise<PrReply<PullRequest>>
  pair(pr: PullRequest, request: Extract<PrRemote, { op: 'pair' }>): Promise<PrReply<PullRequest>>
  interact(pr: PullRequest, request: Exclude<PrRemote, { op: 'pair' | 'unpair' }>): Promise<PrReply<PullRequest>>
}
