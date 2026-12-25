import { workflows } from './actions'
import type { GitHubClient } from '../../ports/github-client'
import { systemGh, type GitHubCall } from './command'
import { authenticatedInteraction, pairRemote } from './pr-interact'
import { loginOf, list, online, publish, mergeRemote, repositoryOf, tipOf } from './pr-remote'
import { githubAction, remotePulls } from './publish'

/** Jeder Aufruf eines Abrufs endet mit ihm; nach dem Abbruch beginnt keiner mehr. */
function until(gh: GitHubCall, signal: AbortSignal | undefined): GitHubCall {
  return signal ? async (args) => (signal.aborted ? undefined : gh(args, signal)) : gh
}

/** Eine Instanz pro App. Die Anmeldung wird bei jedem Zugriff neu ermittelt. */
export function createGitHubClient(gh: GitHubCall = systemGh): GitHubClient {
  return {
    kind: 'github',
    repositoryOf,
    async account(_repository, signal) {
      const login = await loginOf(until(gh, signal))
      return login ? { value: { login } } : { reason: 'forbidden' }
    },
    tip: (repository, branch) => tipOf(gh, repository, branch),
    workflows: (repository, input) => workflows(gh, repository, input),
    login: () => loginOf(gh),
    remotePulls: (url, base) => remotePulls(url, base, gh),
    nativeAction: (status, input, baseHash, allowed) => githubAction(gh, status, input, baseHash, allowed),
    list: (repository, signal) => list(until(gh, signal), repository),
    inspect: (repository, pr, local, signal) => online(until(gh, signal), repository, pr, local),
    publish: (repository, pr, action) => publish(gh, repository, pr, action),
    merge: (repository, pr, action) => mergeRemote(gh, repository, pr, action),
    pair: (pr, input) => pairRemote(gh, pr, input),
    interact: (pr, input) => authenticatedInteraction(gh, pr, input)
  }
}
