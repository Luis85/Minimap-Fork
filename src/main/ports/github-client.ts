import type { WorkflowRequest, WorkflowReport } from '../../shared/pr-actions'
import type { PrRemote } from '../../shared/pr-remote'
import type { PrInspection, PullRequest } from '../../shared/pull-requests'
import type { GitPublishRequest, GitPublishStatus, GitPublishOutcome } from '../../shared/sessions/native-git'
import type { HandedPullsRemote } from './handed-pulls'
import type { IdeaPulls } from './idea-publish'
import type { ClaimRemote } from './pull-request-claims'
import type {
  CommitFile,
  FastlaneChange,
  HandoverOrder,
  HandoverReply,
  PrReply,
  PrWrite,
  PullRefresh
} from './pull-request-git'
import type { KnownPulls, PullsReply } from './pull-request-watch'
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
  /** Der Stand für die Ereignisse der Pull Requests (workflows/71), mit möglichst einer Anfrage. */
  watched(repository: string, known?: KnownPulls): Promise<PullsReply>
  /** Die Ansprüche der Rechner (workflows/85); das Einzige, was Minimap von selbst auf GitHub schreibt, ohne Klick. */
  claims(repository: string): ClaimRemote
  /** Setzt oder entfernt das Label der Fastlane (workflows/87), nur auf Klick eines Menschen. */
  fastlane(repository: string, number: number, change: FastlaneChange): Promise<PrReply<true>>
  inspect(repository: string, pr: PullRequest, local?: PrInspection): Promise<PrReply<PrInspection>>
  publish(repository: string, pr: PullRequest, action: PrWrite): Promise<PrReply<PullRequest>>
  merge(repository: string, pr: PullRequest, action: PrWrite): Promise<PrReply<PullRequest>>
  pair(pr: PullRequest, request: Extract<PrRemote, { op: 'pair' }>): Promise<PrReply<PullRequest>>
  interact(pr: PullRequest, request: Exclude<PrRemote, { op: 'pair' | 'unpair' }>): Promise<PrReply<PullRequest>>
}
