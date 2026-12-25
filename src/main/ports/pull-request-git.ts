/**
 * Was die Erweiterung „Pull Requests“ in einer Umgebung von Git und GitHub braucht (`PullRequestGit`): den Stand lesen und
 * abgleichen, veröffentlichen, zusammenführen, Ansprüche und das Label der Fastlane. Jede Antwort nennt Wert oder Grund.
 */
import type { WorkflowRequest, WorkflowReport } from '../../shared/pr-actions'
import type { PrRemote } from '../../shared/pr-remote'
import type { ClaimRemote, ClaimReply } from './pull-request-claims'
import type { KnownPulls, PullsReply } from './pull-request-watch'
import type { LabelLooks } from '../../shared/pr-labels'
import type { PrAction, PrGithub, PrInspection, PrReason, PullRequest } from '../../shared/pull-requests'

export type PrWrite = Extract<PrAction, { kind: 'push' | 'publish' | 'merge' }>
export type PrReply<T> = { value: T } | { reason: PrReason }

/** Fastlane an oder aus (workflows/87). `looks`: wie das Label aussieht, wenn es im Repository noch fehlt. */
export interface FastlaneChange {
  on: boolean
  looks: LabelLooks
}

/** Alles, was das Label braucht: Repository und Nummer; ohne `github` liegt er nicht auf GitHub. */
export interface LabelledPull {
  github: Pick<PrGithub, 'repository' | 'number'> | null
}

export interface PullRequestGit {
  workflows?(env: string, input: WorkflowRequest): Promise<PrReply<WorkflowReport>>
  interact?(env: string, pr: PullRequest, request: PrRemote): Promise<PrReply<PullRequest>>
  inspect(env: string, pr: PullRequest): Promise<PrReply<PrInspection>>
  sync(env: string): Promise<PrReply<{ items: PullRequest[]; login: string | null }>>
  /** Der Stand für die Ereignisse (workflows/71); `known` eines anderen Repositorys gilt nicht. */
  watched(env: string, known?: KnownPulls): Promise<PullsReply>
  /** Der Zugang zu den Ansprüchen im Repository der Umgebung (workflows/85). */
  claims(env: string): Promise<ClaimReply<ClaimRemote>>
  /** Setzt oder entfernt das Label der Fastlane, nur auf Klick eines Menschen; steht es schon so, ist es getan. */
  fastlane(env: string, pr: LabelledPull, change: FastlaneChange): Promise<PrReply<true>>
  run(env: string, pr: PullRequest, action: PrWrite): Promise<PrReply<PullRequest>>
}
