/**
 * Branch, Checkout und Worktrees einer Umgebung als Stand mit Änderungen (git/12), für jeden Aufrufer. Alle Ströme einer
 * Umgebung teilen sich ihre Wächter; was ein anderer als der Besitzer nicht sehen darf, fehlt je Strom. Schließt die
 * Umgebung, enden ihre Ströme (`environmentClosed`) und mit dem letzten der Wächter.
 */
import type { AbsolutePath } from '../../shared/brands'
import type { CheckoutStatus } from '../../shared/git/checkout-status'
import type { WorktreeSupport, WorktreeView } from '../../shared/git/worktrees'
import { folderKey, type PathPlatform } from '../../shared/path-containment'
import { createFeed, createFeedSet } from '../page/feed'
import { agentView, type PathCaller } from '../ports/data-folder'
import type { Disposable } from '../ports/disposable'
import type { GitCli } from '../ports/git-cli'
import type { GitFiles } from '../ports/git-files'
import { readCheckout } from './checkout-watch'
import type { FollowEnvironment } from './environment-watch'
import { repositoryView, type RepositoryView } from './repository-view'
import type { Worktrees } from './worktree-watch'

interface GitStreamParts {
  cli: Pick<GitCli, 'version' | 'status'>
  files: GitFiles
  platform: PathPlatform
  branches: { follow: FollowEnvironment<string | null> }
  checkouts: { follow: FollowEnvironment<CheckoutStatus | null> }
  worktrees: Pick<Worktrees, 'follow' | 'looked' | 'hasViews'>
}

interface WatchedWorktrees {
  support: WorktreeSupport
  worktrees: WorktreeView[]
}
const outside = { reason: 'outside-scope' } as const

/** Ein Strom über einem geteilten Wächter: `seen` macht aus dessen Stand den des Aufrufers. */
function streamOf<Shared, Value>(
  follow: (seen: (value: Shared) => void) => Disposable,
  seen: (value: Shared) => Promise<Value>
) {
  let arrived = (): void => undefined
  const first = new Promise<void>((resolve) => (arrived = resolve))
  let last: { value: Shared } | undefined
  return createFeed<Value, Value>({
    async read() {
      await first
      return seen(last!.value)
    },
    same: (before, now) => JSON.stringify(before) === JSON.stringify(now),
    change: (_before, now) => now,
    watch: (on) =>
      follow((value) => {
        last = { value }
        arrived()
        on.refresh()
      }),
    collectMs: 0,
    // Der erste Stand meldet es dem Aufrufer selbst; danach gilt der letzte weiter.
    failed: () => undefined
  })
}

export function createGitStreams(parts: GitStreamParts) {
  const { platform } = parts
  /** Die offenen Ströme je Umgebung. */
  const open = new Map<string, ReturnType<typeof createFeedSet>>()

  /** Wer sie vor dem ersten Warten holt, endet auch dann mit der Umgebung, wenn sie schließt, bevor der Strom beginnt. */
  function streamsOf(environment: AbsolutePath): ReturnType<typeof createFeedSet> {
    const key = folderKey(environment, platform)
    const feeds = open.get(key) ?? createFeedSet()
    open.set(key, feeds)
    return feeds
  }

  /** Die Sicht des Aufrufers; `undefined`, wenn die Umgebung für ihn ganz zu ist. */
  const viewOf = (environment: AbsolutePath, viewer: PathCaller): Promise<RepositoryView | undefined> =>
    repositoryView(environment, { files: agentView(parts.files, viewer), platform }, viewer)

  async function branch(environment: AbsolutePath, viewer: PathCaller) {
    const feeds = streamsOf(environment)
    if (!(await viewOf(environment, viewer))) return outside
    return feeds.own(
      streamOf<string | null, { branch: string | null }>(
        (seen) => parts.branches.follow(environment, seen),
        async (now) => ({ branch: now })
      )
    )
  }

  async function checkout(environment: AbsolutePath, viewer: PathCaller) {
    const feeds = streamsOf(environment)
    const view = await viewOf(environment, viewer)
    const seenBy = await view?.at(null)
    if (!view || !seenBy) return outside
    /** Der Stand ohne Dateien, die für ihn zu sind; die Zahlen des Wächters zählten sie mit. */
    const counted = (): Promise<CheckoutStatus | null> =>
      readCheckout(environment, { cli: parts.cli, files: agentView(parts.files, viewer), open: seenBy.open })
    return feeds.own(
      streamOf<CheckoutStatus | null, { checkout: CheckoutStatus | null }>(
        (seen) => parts.checkouts.follow(environment, seen),
        async (now) => ({ checkout: now && !view.whole ? await counted() : now })
      )
    )
  }

  /** Wartet den ersten Blick ab: Vorher sähe eine Umgebung mit Worktrees aus wie eine ohne. */
  async function worktrees(environment: AbsolutePath, viewer: PathCaller, signal: AbortSignal) {
    const feeds = streamsOf(environment)
    const view = await viewOf(environment, viewer)
    if (!view) return outside
    const held = parts.worktrees.follow(environment)
    if (signal.aborted) held.dispose()
    else signal.addEventListener('abort', () => held.dispose(), { once: true })
    await parts.worktrees.looked(environment)
    if (!parts.worktrees.hasViews(environment)) {
      held.dispose()
      return { reason: 'git-failed' } as const
    }
    const isOpen = async (one: WorktreeView): Promise<WorktreeView[]> =>
      (await view.shutFolder(one.path)) ? [] : [one]
    return feeds.own(
      streamOf<WatchedWorktrees, WatchedWorktrees>(
        (seen) =>
          parts.worktrees.follow(environment, { seen: (listed, support) => seen({ support, worktrees: listed }) }),
        async ({ support, worktrees: listed }) => ({
          support,
          worktrees: (await Promise.all(listed.map(isOpen))).flat()
        })
      )
    )
  }

  function end(key: string): void {
    const feeds = open.get(key)
    open.delete(key)
    feeds?.dispose()
  }

  return {
    ...{ branch, checkout, worktrees },
    /** Die Umgebung ist geschlossen: Ihre Ströme enden. */
    environmentClosed: (environment: AbsolutePath): void => end(folderKey(environment, platform)),
    dispose(): void {
      for (const key of [...open.keys()]) end(key)
    }
  }
}

export type GitStreams = ReturnType<typeof createGitStreams>
