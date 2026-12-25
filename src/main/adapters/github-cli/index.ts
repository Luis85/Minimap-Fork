import { workflows } from './actions'
import type { GitHubClient } from '../../ports/github-client'
import { handedPulls } from './handed-pulls'
import { handOver } from './handover'
import { ideaPulls } from './idea-pulls'
import { systemGh, type GitHubCall } from './command'
import { authenticatedInteraction, pairRemote } from './pr-interact'
import { loginOf, list, online, publish, mergeRemote } from './pr-remote'
import { commitTexts, refreshPulls } from './refresh'
import { githubAction, remotePulls } from './publish'

/** Eine Instanz pro App. Die Anmeldung wird bei jedem Zugriff neu ermittelt. */
export function createGitHubClient(gh: GitHubCall = systemGh): GitHubClient {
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
    inspect: (repository, pr, local) => online(gh, repository, pr, local),
    publish: (repository, pr, action) => publish(gh, repository, pr, action),
    merge: (repository, pr, action) => mergeRemote(gh, repository, pr, action),
    pair: (pr, input) => pairRemote(gh, pr, input),
    interact: (pr, input) => authenticatedInteraction(gh, pr, input)
  }
}
