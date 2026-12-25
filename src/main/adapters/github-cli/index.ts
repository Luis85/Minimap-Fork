import { workflows } from './actions'
import type { GitHubClient } from '../../ports/github-client'
import { createClaimRemotes } from './claims'
import { askGh, systemGh, type GitHubCall } from './command'
import { handedPulls } from './handed-pulls'
import { handOver } from './handover'
import { ideaPulls } from './idea-pulls'
import { createFastlaneWriter } from './labels'
import { authenticatedInteraction, pairRemote } from './pr-interact'
import { loginOf, list, online, publish, mergeRemote } from './pr-remote'
import { readPulls, type GitHubAsk } from './pr-watch'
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

/** Eine Instanz pro App. Die Anmeldung wird bei jedem Zugriff neu ermittelt. */
export function createGitHubClient(
  gh: GitHubCall = systemGh,
  ask: GitHubAsk = gh === systemGh ? askGh : askVia(gh),
  request: GitHubRequest = gh === systemGh ? createRequest() : async () => ({ reason: 'unavailable' })
): GitHubClient {
  return {
    ideas: ideaPulls(gh),
    handed: handedPulls(gh),
    workflows: (repository, input) => workflows(gh, repository, input),
    login: () => loginOf(gh),
    remotePulls: (url, base) => remotePulls(url, base, gh),
    nativeAction: (status, input, baseHash, allowed) => githubAction(gh, status, input, baseHash, allowed),
    list: (repository) => list(gh, repository),
    refresh: (repository, known) => refreshPulls(gh, repository, known),
    texts: (repository, files) => commitTexts(gh, repository, files),
    handOver: (repository, order) => handOver(gh, repository, order),
    watched: (repository, known) => readPulls(ask, repository, known),
    claims: createClaimRemotes(request),
    fastlane: createFastlaneWriter(request),
    inspect: (repository, pr, local) => online(gh, repository, pr, local),
    publish: (repository, pr, action) => publish(gh, repository, pr, action),
    merge: (repository, pr, action) => mergeRemote(gh, repository, pr, action),
    pair: (pr, input) => pairRemote(gh, pr, input),
    interact: (pr, input) => authenticatedInteraction(gh, pr, input)
  }
}
