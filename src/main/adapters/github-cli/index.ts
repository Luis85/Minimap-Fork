import { workflows } from './actions'
import type { FeedbackGitHub } from '../../ports/feedback-github'
import type { GitHubClient } from '../../ports/github-client'
import { createClaimRemotes } from './claims'
import { askGh, systemGh, type GitHubCall } from './command'
import { createFeedbackGitHub } from './feedback'
import { handedPulls } from './handed-pulls'
import { handOver } from './handover'
import { ideaPulls } from './idea-pulls'
import { createFastlaneWriter } from './labels'
import { pullFiles } from './pr-files'
import { authenticatedInteraction, pairRemote } from './pr-interact'
import { loginOf, list, online, publish, mergeRemote, repositoryOf } from './pr-remote'
import { readPulls } from './pr-watch'
import type { GitHubAsk } from './query'
import { commitTexts, refreshPulls } from './refresh'
import { githubAction, remotePulls } from './publish'
import { createRequest, type GitHubRequest } from './request'

/** Ein Ersatz für `gh` nennt keinen Grund. */
function askVia(gh: GitHubCall): GitHubAsk {
  return async (args) => {
    const value = await gh(args)
    return value === undefined ? { reason: 'unavailable' } : { value }
  }
}

/** Jeder Aufruf eines Abrufs endet mit ihm; nach dem Abbruch beginnt keiner mehr. */
function until(gh: GitHubCall, signal: AbortSignal | undefined): GitHubCall {
  return signal ? async (args, _own, failed) => (signal.aborted ? undefined : gh(args, signal, failed)) : gh
}

const packageRequired = async () => ({ reason: 'feedback-package-required' as const })
const closedFeedback: FeedbackGitHub = Object.freeze({
  account: packageRequired,
  create: packageRequired,
  find: packageRequired
})

/** Nur für den Fensterstart aus dem Paket. Der Test- und der kopflose Einstieg bekommen diesen Zugang nie. */
export function createGitHubWithFeedback(): GitHubClient {
  return { ...createGitHubClient(), feedback: createFeedbackGitHub() }
}

/** Eine Instanz pro App. Die Anmeldung wird bei jedem Zugriff neu ermittelt. Feedback braucht einen eigenen Zugang. */
export function createGitHubClient(
  gh: GitHubCall = systemGh,
  ask: GitHubAsk = gh === systemGh ? askGh : askVia(gh),
  request: GitHubRequest = gh === systemGh ? createRequest() : async () => ({ reason: 'unavailable' })
): GitHubClient {
  const files = pullFiles((signal) => until(gh, signal))
  return {
    kind: 'github',
    feedback: closedFeedback,
    repositoryOf,
    async account(signal) {
      const login = await loginOf(until(gh, signal))
      return login ? { value: { login } } : { reason: 'forbidden' }
    },
    ideas: ideaPulls(gh),
    handed: handedPulls(gh),
    workflows: (repository, input, signal) => workflows(until(gh, signal), repository, input),
    login: () => loginOf(gh),
    remotePulls: (url, base) => remotePulls(url, base, gh),
    nativeAction: (status, input, baseHash, allowed) => githubAction(gh, status, input, baseHash, allowed),
    list: (repository, signal) => list(until(gh, signal), repository),
    refresh: (repository, known) => refreshPulls(gh, repository, known),
    texts: (repository, files) => commitTexts(gh, repository, files),
    handOver: (repository, order) => handOver(gh, repository, order),
    watched: (repository, known, branches) => readPulls(ask, repository, known, branches),
    claims: createClaimRemotes(request),
    fastlane: createFastlaneWriter(request),
    inspect: (repository, pr, known, signal) => online(until(gh, signal), repository, pr, known, files),
    publish: (repository, pr, action) => publish(gh, repository, pr, action),
    merge: (repository, pr, action) => mergeRemote(gh, repository, pr, action),
    pair: (pr, input) => pairRemote(gh, pr, input),
    interact: (pr, input) => authenticatedInteraction(gh, pr, input)
  }
}
