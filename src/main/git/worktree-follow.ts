/**
 * Den Worktrees einer Umgebung folgen (workflow-board/71): je Umgebung ein Beobachter, solange ihr ein Fenster oder ein
 * Dienst folgt. Hier stehen auch die Ordner, die als ihre Worktrees gelten (`rootsOf`), und der zuletzt gemeldete Stand
 * (`worktree-views.ts`). Gesehen wird mit `watchWorktrees`, das hereinkommt (`start`).
 */
import type { WorktreeSupport, WorktreeView } from '../../shared/git/worktrees'
import { sameFolder, type PathPlatform } from '../../shared/path-containment'
import type { Disposable } from '../ports/disposable'
import { createWorktreeViews } from './worktree-views'

export interface WorktreeWatch {
  /** Gleich nachsehen, nicht erst im nächsten Abstand; nach dem Status nur in Worktrees um diese Ordner, ohne Angabe in allen. */
  now(folders?: readonly string[]): void
  /** Der nächste Blick fragt in diesem Worktree nach dem Status. */
  touched(path: string): void
  close(): void
}

/** Je Worktree die Pfade, die `git status` darin nennt, und die committeten Tickets seines Features. */
export interface WorktreePaths {
  changed: Record<string, readonly string[]>
  committed: Record<string, readonly string[]>
  /** Es fehlt ein bekannter Worktree, und Git nannte nicht jeden (worktree-management/36): Fehlen heißt nicht fort. */
  incomplete?: true
}

interface WorktreeListener {
  show(worktrees: WorktreeView[], support: WorktreeSupport, paths: WorktreePaths): void
  /** Die Ordner bei jedem Blick. */
  roots(paths: string[]): void
  /** Ein Blick fand nichts Neues (`next-look.ts`). */
  unchanged(): void
  /** Ein Blick ist zu Ende, gleich ob er etwas fand, nichts Lesbares sah oder scheiterte. */
  looked(): void
}

/** Wer den Worktrees einer Umgebung folgt: ein Strom, der sie zeigt, oder ein Dienst der Umgebung, der sie nur braucht. */
export interface WorktreeFollower {
  seen(worktrees: WorktreeView[], support: WorktreeSupport): void
}

/** Folgt, ohne etwas zu zeigen. */
const QUIET: WorktreeFollower = { seen: () => undefined }

/** Der eine Beobachter einer Umgebung. */
interface EnvironmentWorktrees {
  readonly followers: Set<WorktreeFollower>
  watch: WorktreeWatch | undefined
  paths: string[] | undefined
  last: { worktrees: WorktreeView[]; support: WorktreeSupport } | undefined
  /** Endet mit dem ersten Blick, gleich wie er ausging, oder mit dem Beobachter. */
  readonly looked: Promise<void>
}

interface FollowParts {
  platform: PathPlatform
  /** Beginnt, die Umgebung zu beobachten. */
  start(environmentPath: string, listener: WorktreeListener): WorktreeWatch
  /** Die Ordner einer Umgebung, wie sie ab jetzt gelten, auch wenn sich nichts änderte. */
  rootsNow(environmentPath: string, roots: readonly string[]): void
  /** Die Ordner einer Umgebung haben sich geändert. */
  rootsChanged(): void
  /** Ein Blick auf die Umgebung fand nichts Neues (`next-look.ts`). */
  unchanged(environmentPath: string): void
}

export function createWorktreeFollowing({ platform, start, rootsNow, rootsChanged, unchanged }: FollowParts) {
  /** Je Umgebung ihr Beobachter. */
  const watched = new Map<string, EnvironmentWorktrees>()
  /**
   * Gerade angelegte Worktrees je Umgebung: Sie gelten sofort als Ordner der
   * Umgebung, nicht erst, wenn ein Beobachter sie gelistet hat. So findet ein
   * zweiter Start (Vertrauensfrage, „Erneut versuchen“) seinen Worktree auch,
   * während der Beobachter noch nachsieht.
   */
  const fresh = new Map<string, string[]>()
  /** Die zuletzt gemeldeten Worktrees je Beobachter, für Board und Autopilot. */
  const { setViews, ...views } = createWorktreeViews<EnvironmentWorktrees>()

  function rootsOf(environmentPath: string): readonly string[] {
    const paths = watched.get(environmentPath)?.paths ?? []
    return [...new Set([...paths, ...(fresh.get(environmentPath) ?? [])])]
  }

  function setRoots(environmentPath: string, owner: EnvironmentWorktrees, paths: string[] | undefined): void {
    const before = rootsOf(environmentPath)
    owner.paths = paths
    if (!paths) watched.delete(environmentPath)
    // Hat ein Beobachter den neuen Worktree gelistet, gilt seine Liste.
    const waiting = (fresh.get(environmentPath) ?? []).filter(
      (path) => !paths?.some((listed) => sameFolder(listed, path, platform))
    )
    if (waiting.length) fresh.set(environmentPath, waiting)
    else fresh.delete(environmentPath)
    const after = rootsOf(environmentPath)
    rootsNow(environmentPath, after)
    if (before.length !== after.length || before.some((path, index) => path !== after[index])) rootsChanged()
  }

  /** Beobachtet die Umgebung ab jetzt, mit einem Beobachter für alle, die ihr folgen. */
  function observe(environmentPath: string): EnvironmentWorktrees {
    let settle = (): void => undefined
    const owner: EnvironmentWorktrees = {
      ...{ followers: new Set<WorktreeFollower>(), watch: undefined, paths: undefined, last: undefined },
      looked: new Promise<void>((resolve) => (settle = resolve))
    }
    watched.set(environmentPath, owner)
    const watch = start(environmentPath, {
      show(worktrees, support, { changed, committed, incomplete }) {
        owner.last = { worktrees, support }
        for (const follower of [...owner.followers]) follower.seen(worktrees, support)
        setViews(
          owner,
          environmentPath,
          worktrees.map((view) => ({
            ...view,
            changed: changed[view.path] ?? [],
            committed: committed[view.path] ?? []
          })),
          incomplete
        )
      },
      roots: (paths) => setRoots(environmentPath, owner, paths),
      unchanged: () => unchanged(environmentPath),
      looked() {
        // Ein Blick ohne Ergebnis: Wer zeigt, erfährt es; für Board und Auslöser bleiben die Worktrees unbekannt.
        if (!owner.last) {
          owner.last = { worktrees: [], support: 'silent' }
          for (const follower of [...owner.followers]) follower.seen([], 'silent')
        }
        settle()
      }
    })
    owner.watch = {
      now: watch.now,
      touched: watch.touched,
      close() {
        watch.close()
        settle()
      }
    }
    return owner
  }

  /** Folgt den Worktrees der Umgebung, bis `dispose`; der letzte beendet den Beobachter. */
  function follow(environmentPath: string, asked: WorktreeFollower = QUIET): Disposable {
    const follower = { ...asked }
    const known = watched.get(environmentPath)
    const owner = known ?? observe(environmentPath)
    owner.followers.add(follower)
    if (known) {
      if (known.last) follower.seen(known.last.worktrees, known.last.support)
      known.watch?.now()
    }
    return {
      dispose() {
        if (!owner.followers.delete(follower) || owner.followers.size > 0) return
        owner.watch?.close()
        setRoots(environmentPath, owner, undefined)
        setViews(owner, environmentPath, undefined)
      }
    }
  }

  return {
    ...views,
    follow,
    rootsOf,
    /** Ein Worktree, den Git eben anlegte oder nannte, gilt sofort als Ordner der Umgebung. */
    addRoot(environmentPath: string, path: string): void {
      fresh.set(environmentPath, [...(fresh.get(environmentPath) ?? []), path])
      rootsChanged()
    },
    /** Der Beobachter der Umgebung sieht gleich nach, wenn es einen gibt. */
    lookNow: (environmentPath: string, folders?: readonly string[]): void =>
      watched.get(environmentPath)?.watch?.now(folders),
    /** In diesem Worktree hat sich etwas getan; vorgezogen wird deshalb kein Blick. */
    touched: (environmentPath: string, path: string): void => watched.get(environmentPath)?.watch?.touched(path),
    /** Wartet den ersten Blick auf die Worktrees einer Umgebung ab, der gerade jemand folgt; sonst gleich zu Ende. */
    looked: async (environmentPath: string): Promise<void> => watched.get(environmentPath)?.looked
  }
}
