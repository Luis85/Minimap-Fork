/**
 * Was die Ansicht eines Worktrees liest (worktree-management/16, 30, 34), nur
 * lesend: ihre Listen, den Inhalt eines Commits und den Diff einer Datei. Die
 * Commits der zuletzt gelesenen Liste merkt es sich; nur sie gibt es einzeln.
 * Für die Operationen `git.*` (git/12) antwortet `asked`: Dort zählt auch, was der
 * Kern jetzt für die Umgebung kennt, ohne dass eine Ansicht es vorher nannte.
 */
import type { ReviewDiffRequest } from '../../shared/git/review-diff'
import { readWorktreeText, readReviewDiff, type ReviewSnapshot } from './review-diff'
import type { WorktreeDiffTarget } from '../../shared/git/worktree-diff'
import type { CleanUpSources } from './worktree-cleanup'
import { credentialRefusal } from './covered-files'
import { createWorktreeCommits } from './worktree-commits'
import type { CredentialRows, OpenRows } from '../ports/repository-view'
import { worktreeCommitsNow, worktreeDetails } from './worktree-details'
import { worktreeDiff } from './worktree-diff'
import { agentView } from '../ports/data-folder'
import type { WorktreeMemory } from './worktree-memory'

/** Was ein anderer als der Besitzer sieht: seine Dateien und welche Zeilen einer Liste ihm offen stehen. */
export interface WorktreeSeen {
  files: CleanUpSources['files']
  open: OpenRows
  credentials: CredentialRows
}

export function createWorktreeReads(
  sources: CleanUpSources,
  memory: Pick<WorktreeMemory, 'recall'>,
  rootsOf?: (repo: string) => readonly string[]
) {
  const commits = createWorktreeCommits(sources.cli)
  /** Je Worktree die jüngste laufende Lesung: Endet eine ältere später, ändert sie die Liste der Commits nicht mehr. */
  const reviews = new Map<string, Map<string, ReviewSnapshot>>()
  const newest = new Map<string, symbol>()
  /** Der Stand für die Prüfung, frisch gelesen, mit dem Ordner, wie Git ihn nennt. */
  async function reviewNow(environmentPath: string, path: string, from: CleanUpSources) {
    let found: { path: string; snapshot: ReviewSnapshot } | undefined
    const details = await worktreeDetails(environmentPath, path, from, memory, (folder, snapshot) => {
      found = { path: folder, snapshot }
    })
    return found ?? ({ reason: !details.ok && details.reason === 'git' ? 'unreadable' : 'unknown-worktree' } as const)
  }
  const commitsNow = (environmentPath: string, worktree: string) => () =>
    worktreeCommitsNow(environmentPath, worktree, sources, memory)

  const shown = {
    /** Was die Ansicht des Worktrees `path` (oder mit `null` des Hauptordners) zeigt. */
    async details(environmentPath: string, path: string | null) {
      if (path === null) return worktreeDetails(environmentPath, path, sources, memory)
      const key = `${environmentPath}\0${path}`
      const reading = Symbol(key)
      newest.set(key, reading)
      let reviewed: ReviewSnapshot | undefined
      const details = await worktreeDetails(environmentPath, path, sources, memory, (_, snapshot) => {
        reviewed = snapshot
      })
      if (newest.get(key) !== reading) return details
      newest.delete(key)
      if (reviewed && rootsOf?.(environmentPath).includes(path)) {
        const known = reviews.get(environmentPath) ?? new Map<string, ReviewSnapshot>()
        known.set(path, reviewed)
        reviews.set(environmentPath, known)
      } else reviews.get(environmentPath)?.delete(path)
      commits.setListed(environmentPath, path, details.ok ? (details.commits ?? []) : undefined)
      return details
    },
    /**
     * Eine eigene Lesung für die automatische Review: Liste und Diffs aus demselben Stand.
     * Sie ändert weder den Stand der Ansicht noch deren Commit-Liste, und ein Neuladen der
     * Ansicht ändert ihren Stand nicht. Was sie liest, geht an einen Agenten: Minimaps Datenordner ist darum zu.
     */
    async reviewRead(environmentPath: string, path: string) {
      let reviewed: ReviewSnapshot | undefined
      const details = await worktreeDetails(environmentPath, path, sources, memory, (_, snapshot) => {
        reviewed = snapshot
      })
      const seen = { ...sources, files: agentView(sources.files) }
      const own = rootsOf?.(environmentPath).includes(path) ? reviewed : undefined
      return {
        details,
        mainFolder: reviewed?.mainFolder,
        diff: (input: ReviewDiffRequest) =>
          readReviewDiff(environmentPath, input, input.path === path ? own : undefined, seen)
      }
    },
    reviewText(repo: string, input: ReviewDiffRequest) {
      return readWorktreeText(input, reviews.get(repo)?.get(input.path), sources.files)
    },
    reviewDiff(repo: string, input: ReviewDiffRequest) {
      return readReviewDiff(repo, input, reviews.get(repo)?.get(input.path), sources)
    },
    forget(repo: string, paths: readonly string[]) {
      const known = reviews.get(repo)
      if (!known) return
      for (const path of known.keys()) if (!paths.includes(path)) known.delete(path)
      if (!known.size) reviews.delete(repo)
    },
    commitContent: commits.commitContent,
    /** Der Diff einer Datei aus den Listen der Ansicht oder aus einem ihrer Commits. */
    diff: (environmentPath: string, target: WorktreeDiffTarget) =>
      worktreeDiff(environmentPath, target, sources, memory, commits)
  }

  /**
   * Dieselben Fragen für eine Operation. Der Besitzer (`undefined`) liest aus dem Stand seiner Ansicht, und wo es keinen
   * gibt, frisch. Jeder andere liest immer frisch und nur, was ihm offen steht; davon bleibt nichts im geteilten Stand.
   */
  function asked(seen: WorktreeSeen | undefined) {
    const own = { ...sources, ...seen }
    const contents = {
      commitContent: (environmentPath: string, worktree: string, hash: string) =>
        seen
          ? commits.openContent(environmentPath, hash, commitsNow(environmentPath, worktree), seen.open)
          : commits.commitContent(environmentPath, worktree, hash, commitsNow(environmentPath, worktree))
    }
    /** Der Stand, aus dem die Datei der Prüfung kommt, oder warum sie nicht herausgeht. */
    async function reviewed(repo: string, { path, file, source }: ReviewDiffRequest) {
      const snapshot = seen ? undefined : reviews.get(repo)?.get(path)
      const found = snapshot ? { path, snapshot } : await reviewNow(repo, path, own)
      if ('reason' in found || !seen) return found
      const list = (source === 'committed' ? found.snapshot.files : found.snapshot.uncommitted) ?? []
      const row = list.find((one) => one.path === file) ?? { path: file }
      return (await credentialRefusal(row, list, seen.credentials)) ?? found
    }
    return {
      details: (environmentPath: string, path: string | null) =>
        seen ? worktreeDetails(environmentPath, path, own, memory) : shown.details(environmentPath, path),
      ...contents,
      diff: (environmentPath: string, target: WorktreeDiffTarget) =>
        worktreeDiff(environmentPath, target, own, memory, contents),
      async reviewText(repo: string, input: ReviewDiffRequest) {
        const found = await reviewed(repo, input)
        return 'reason' in found ? found : readWorktreeText({ ...input, path: found.path }, found.snapshot, own.files)
      },
      async reviewDiff(repo: string, input: ReviewDiffRequest) {
        const found = await reviewed(repo, input)
        return 'reason' in found ? found : readReviewDiff(repo, { ...input, path: found.path }, found.snapshot, own)
      }
    }
  }
  return { ...shown, asked }
}
