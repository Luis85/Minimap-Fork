import type { GitInbox } from '../../ports/git'
import type { GitAdapters } from '../../ports/git-adapters'
import { standaloneGitInbox as createInbox } from './git/standalone-inbox'

/** Eigener, fensterloser Einstieg. Es werden nur die zwei Leseoperationen gebunden. */
export function standaloneGitInbox(cli: Pick<GitAdapters['gitCli'], 'trackedInbox' | 'listWorktrees'>): GitInbox {
  return createInbox({
    trackedInbox: (...args) => cli.trackedInbox(...args),
    listWorktrees: (...args) => cli.listWorktrees(...args)
  })
}
