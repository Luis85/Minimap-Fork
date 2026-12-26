/**
 * Git lesen, für jeden Aufrufer (git/08): die Fragen der Git-Leiste ohne Fenster, je Umgebung und Aufrufer. Was ein
 * anderer als der Besitzer nicht sehen darf, entscheidet `repositoryView`; jede Frage beginnt mit ihr.
 */
import type { AbsolutePath } from '../../shared/brands'
import type { BranchesInfo } from '../../shared/git/branches'
import type { CommitDetails } from '../../shared/git/commit-details'
import type { Comparison, HistoryScope, Inspection } from '../../shared/git/explore'
import type { GitDiffTarget, GitPatch } from '../../shared/git/git-bar'
import type { GitInstallation, GitRequirement } from '../../shared/git/git-requirement'
import type { History } from '../../shared/git/history'
import { sessionsInMainFolder, type FolderSession } from '../../shared/git/main-folder-sessions'
import type { GitSyncInfo } from '../../shared/git/remotes'
import type { Stash, StashFiles } from '../../shared/git/stashes'
import type { WorkingState } from '../../shared/git/working-changes'
import type { PathPlatform } from '../../shared/path-containment'
import type { Session } from '../../shared/session'
import { createFeed } from '../page/feed'
import { agentView, type PathCaller } from '../ports/data-folder'
import type { Disposable } from '../ports/disposable'
import type { Feed } from '../ports/feed'
import type { GitCli } from '../ports/git-cli'
import type { GitFiles } from '../ports/git-files'
import type { GitWorktrees } from '../ports/git-worktrees'
import {
  readBranches,
  readCommit,
  readComparison,
  readHistory,
  readPatch,
  readStashes,
  readStashFiles,
  readSyncInfo,
  readWorkingState
} from './git-bar'
import { outside, type Answer, type GitBarSources } from './git-bar-sources'
import { readInspection } from './git-inspect'
import { inspectRepository } from './git-requirement'
import { previewDiscard, type Selection } from './panel-discard'
import { repositoryView } from './repository-view'

export interface GitReadingParts {
  cli: GitBarSources['cli'] & Pick<GitCli, 'head'>
  files: GitFiles
  platform: PathPlatform
  /** Die Installation von Git; `refresh` prüft sie neu. */
  installation(refresh: boolean): Promise<GitInstallation>
  /** Meldet, dass sich die Installation geändert hat. */
  onInstallation(listener: () => void): Disposable
  /** Die Sessions der Umgebung, frisch gelesen. */
  sessions(environment: AbsolutePath): Promise<readonly Session[]>
  worktrees: Pick<GitWorktrees, 'follow' | 'looked'>
}

/** Die Sessions im Hauptordner; `null`: Von einer ist nicht bekannt, wo sie läuft. */
type FolderSessions = { sessions: FolderSession[] | null } | { reason: 'preview-unavailable' | 'outside-scope' }

export interface GitReading {
  workingState(): Promise<Answer<WorkingState>>
  history(count: number, scope?: HistoryScope): Promise<Answer<History>>
  commit(hash: string): Promise<Answer<CommitDetails>>
  diff(target: GitDiffTarget): Promise<Answer<GitPatch>>
  compare(query: Comparison): ReturnType<typeof readComparison>
  inspect(query: Inspection): ReturnType<typeof readInspection>
  stashes(): Promise<Answer<{ stashes: Stash[] }>>
  stashFiles(stash: Pick<Stash, 'hash' | 'untracked'>): Promise<Answer<StashFiles>>
  syncInfo(): Promise<Answer<GitSyncInfo>>
  branches(): Promise<Answer<BranchesInfo>>
  discardPreview(selection: Selection): Promise<{ proof: string | null } | { reason: 'outside-scope' }>
  sessionsInFolder(): Promise<FolderSessions>
}

/** Die Sessions im Hauptordner, nach dem ersten Blick auf die Worktrees: Vorher zählte eine Session darin zum Hauptordner. */
async function sessionsIn(parts: GitReadingParts, environment: AbsolutePath): Promise<FolderSessions> {
  const worktrees = parts.worktrees.follow(environment)
  try {
    await parts.worktrees.looked(environment)
    const current = await parts.sessions(environment)
    // Läuft eine Session, deren Ort niemand kennt, wäre jede Liste unvollständig.
    if (current.some((item) => !item.worktree && !item.location && item.status !== 'ended')) return { sessions: null }
    return { sessions: sessionsInMainFolder(current) }
  } catch {
    return { reason: 'preview-unavailable' }
  } finally {
    worktrees.dispose()
  }
}

/** Baut je Umgebung und Aufrufer die Fragen. */
export function createGitReading(parts: GitReadingParts) {
  const { platform } = parts

  function reading(environment: AbsolutePath, viewer: PathCaller): GitReading {
    const files = agentView(parts.files, viewer)
    const viewed = () => repositoryView(environment, { files, platform }, viewer)
    async function ask<T>(read: (sources: GitBarSources) => Promise<Answer<T>>): Promise<Answer<T>> {
      const view = await viewed()
      if (!view) return outside
      return read({
        ...{ cli: parts.cli, files, platform, view },
        readText: async (target, maxBytes) => files.readTextLimited?.(target, maxBytes)
      })
    }
    return {
      workingState: () => ask((sources) => readWorkingState(environment, sources)),
      history: (count, scope) => ask((sources) => readHistory(environment, count, sources, scope)),
      commit: (hash) => ask((sources) => readCommit(environment, hash, sources)),
      diff: (target) => ask((sources) => readPatch(environment, target, sources)),
      compare: (query) => ask((sources) => readComparison(environment, query, sources)),
      inspect: (query) => ask((sources) => readInspection(environment, query, sources)),
      stashes: () => ask((sources) => readStashes(environment, sources)),
      stashFiles: (stash) => ask((sources) => readStashFiles(environment, stash, sources)),
      syncInfo: () => ask((sources) => readSyncInfo(environment, sources)),
      branches: () => ask((sources) => readBranches(environment, sources)),
      async discardPreview(selection) {
        const view = await viewed()
        const named = [...selection.tracked, ...selection.untracked].map((path) => ({ path }))
        if (!view || (await view.open(named)).length !== named.length) return { reason: 'outside-scope' }
        return { proof: await previewDiscard(environment, selection, { cli: parts.cli, files, platform }) }
      },
      sessionsInFolder: async () =>
        (await viewed()) ? sessionsIn(parts, environment) : { reason: 'outside-scope' as const }
    }
  }

  /**
   * Installation und Repository als Stand mit Änderungen; ohne Umgebung (Startseite) nur die Installation. Neu gelesen
   * wird, wenn sich die Installation ändert. `refresh` prüft sie einmal neu, vor dem ersten Stand.
   */
  async function requirement(
    environment: AbsolutePath | undefined,
    viewer: PathCaller,
    refresh: boolean
  ): Promise<Feed<GitRequirement, GitRequirement> | { reason: 'outside-scope' }> {
    const files = agentView(parts.files, viewer)
    if (environment !== undefined && !(await repositoryView(environment, { files, platform }, viewer)))
      return { reason: 'outside-scope' }
    let fresh = refresh
    return createFeed<GitRequirement, GitRequirement>({
      async read() {
        const again = fresh
        fresh = false
        return inspectRepository(await parts.installation(again), environment, files, parts.cli, platform)
      },
      same: (before, now) => JSON.stringify(before) === JSON.stringify(now),
      change: (_before, now) => now,
      watch: (on) => parts.onInstallation(on.refresh),
      collectMs: 0,
      // Der erste Stand meldet es dem Aufrufer selbst; danach gilt der letzte weiter.
      failed: () => undefined
    })
  }

  return { reading, requirement }
}

export type GitReadings = ReturnType<typeof createGitReading>
