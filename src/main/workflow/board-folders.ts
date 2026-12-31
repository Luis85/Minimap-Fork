/**
 * Beobachtet den Basisordner einer Umgebung und denselben in jedem aktiven Worktree (worktree-management/12), und
 * meldet nur, dass sich etwas getan haben kann. Wie lange, bestimmt `watch.ts`: solange jemand dem Board folgt.
 */
import { join } from 'node:path'
import type { AbsolutePath } from '../../shared/brands'
import { gitFolder } from '../../shared/git/worktrees'
import { collect } from '../../shared/util/collect'
import type { Disposable } from '../ports/disposable'
import type { EnvironmentFiles } from '../ports/environment-files'
import { watchApart, type FileWatch, type FileWatcher, type WatchEvent } from '../ports/file-watcher'
import type { Logger } from '../ports/logger'
import { resolveRoot } from './read'
import type { BoardWorktreesOf } from './worktree-board'
import type { FolderMark } from './worktree-copies'

/**
 * Was am Board geschah. `touched`: Es kann sich etwas geändert haben. `ready`: Ein Wächter ist angeschlossen; was
 * zwischen Lesen und Anschluss geschah, meldet er nicht einzeln. `root`: Der Basisordner ist ein anderer.
 */
export type BoardTouch = 'touched' | 'ready' | 'root'

/**
 * So lange sammelt es, welche Worktrees angeschlossen sind. Beim Start sind das viele kurz nacheinander, und jede Meldung
 * lässt alle Leser das Board neu lesen (remote-control/350).
 */
const ATTACHED_MS = 1_000

/** `touched` und `rescan` heißen: Es kann sich etwas geändert haben. Fehler stehen nur im Protokoll. */
export const changedOn =
  (path: string, changed: () => void, log: Pick<Logger, 'error'>) =>
  (event: WatchEvent): void => {
    if (event.kind === 'error') log.error(`Beobachten von ${path}`, event.message)
    else if (event.kind !== 'ready') changed()
  }

export interface BoardFolderParts {
  files: EnvironmentFiles
  /** Der Wächter der App (Port `FileWatcher`). */
  watcher: FileWatcher
  log: Pick<Logger, 'error'>
  /** Die aktiven Worktrees einer Umgebung; ohne nur der Hauptordner. */
  worktreesOf?: BoardWorktreesOf | undefined
}

export class BoardFolders implements Disposable {
  private readonly parts: BoardFolderParts
  private readonly environment: AbsolutePath
  private readonly tell: (touch: BoardTouch, worktree?: string) => void
  private root: string | undefined
  private watching: FileWatch | undefined
  /** Je aktivem Worktree der Wächter seines Basisordners; `undefined`, solange er aufgelöst wird. */
  private readonly worktrees = new Map<string, FileWatch | undefined>()
  /**
   * Je beobachtetem Worktree der Stand seines Basisordners (`markOf`). Er gilt schon, solange der Wächter noch anschließt:
   * Sonst läse jede Meldung alle übrigen Worktrees neu. Mit dem Anschluss kommt ein neuer, dann liest es einmal nach.
   */
  private readonly marks = new Map<string, object>()
  private readonly attached = collect(ATTACHED_MS, () => this.tell('ready'))
  private closed = false

  constructor(
    parts: BoardFolderParts,
    environment: AbsolutePath,
    tell: (touch: BoardTouch, worktree?: string) => void
  ) {
    this.parts = parts
    this.environment = environment
    this.tell = tell
  }

  /** Beobachtet ab jetzt diesen Basisordner. Derselbe Ordner behält seine Wächter. */
  show(root: string): void {
    if (this.closed || root === this.root) return
    this.closeAll()
    this.root = root
    this.start(root).catch((error: unknown) => this.parts.log.error(`Beobachten von ${root}`, error))
  }

  private async start(root: string): Promise<void> {
    const { environment } = this
    const { files, watcher } = this.parts
    const resolved = await resolveRoot(files, environment, root)
    if (this.closed || root !== this.root) return
    // Ohne Basisordner die Stelle, an der er liegen sollte: Entsteht er, meldet der Wächter das.
    // Nicht, wenn sie aus der Umgebung hinausführt: Dort beobachtet die App nichts.
    const watchable = 'path' in resolved || (resolved.problem !== 'invalid' && resolved.problem !== 'outside')
    const target = 'path' in resolved ? resolved.path : watchable ? join(environment, root) : undefined
    if (target) {
      // Feature-Ordner, `issues/` und die Dateien darin.
      this.watching = watcher.watch(target, { depth: 2 }, this.events(root, target), {
        environment,
        owner: 'workflow.board'
      })
    }
    this.followWorktrees()
  }

  /**
   * Ein Wächter je aktivem Worktree für seinen Basisordner, wie beim Hauptordner (Tiefe 2). Fehlt der
   * Basisordner dort oder führt er hinaus, beobachtet die App ihn nicht; gelesen wird er trotzdem.
   */
  followWorktrees(): void {
    const { root } = this
    const { files, watcher, log, worktreesOf } = this.parts
    if (this.closed || root === undefined) return
    const active = new Set((worktreesOf?.(this.environment) ?? []).map(({ path }) => path))
    for (const [path, watch] of this.worktrees) {
      if (active.has(path)) continue
      watch?.close()
      this.unwatched(path)
    }
    for (const path of active) {
      if (this.worktrees.has(path)) continue
      this.worktrees.set(path, undefined)
      this.marks.set(path, {})
      void resolveRoot(files, gitFolder(path), root).then(
        (resolved) => {
          const wanted = !this.closed && root === this.root && this.worktrees.has(path)
          if (!wanted || this.worktrees.get(path)) return
          // Ohne Basisordner dort: beim nächsten Angleichen noch einmal versuchen.
          if (!('path' in resolved)) {
            this.unwatched(path)
            return
          }
          const target = resolved.path
          this.worktrees.set(path, watchApart(watcher, path, target, { depth: 2 }, this.events(root, target, path)))
        },
        (error: unknown) => {
          if (root === this.root && this.worktrees.get(path) === undefined) this.unwatched(path)
          log.error(`Beobachten des Worktrees ${path}`, error)
        }
      )
    }
  }

  /** Niemand beobachtet ihn: Kein gelesener Stand gilt. */
  private unwatched(worktree: string): void {
    this.worktrees.delete(worktree)
    this.marks.delete(worktree)
  }

  /** Der Stand des Basisordners im Worktree; ein anderer, sobald sich darin etwas getan haben kann. */
  markOf(worktree: string): FolderMark {
    return this.marks.get(worktree)
  }

  /** Kein Stand gilt mehr: Die App schrieb selbst, und die Meldung des Wächters steht noch aus. */
  forgetMarks(): void {
    for (const path of this.marks.keys()) this.marks.set(path, {})
  }

  /** Nach einem Fehler hängt der Wächter neu an; bis er das meldet, ist nichts bekannt. */
  private mark(worktree: string | undefined, { kind }: WatchEvent): void {
    if (worktree === undefined || !this.worktrees.has(worktree)) return
    if (kind === 'error') this.marks.delete(worktree)
    else if (kind !== 'touched' || this.marks.has(worktree)) this.marks.set(worktree, {})
  }

  private events(root: string, target: string, worktree?: string) {
    const changed = changedOn(target, () => this.tell('touched', worktree), this.parts.log)
    return (event: WatchEvent) => {
      if (this.closed || root !== this.root) return
      this.mark(worktree, event)
      if (event.kind !== 'ready') changed(event)
      else if (worktree === undefined) this.tell('ready')
      else this.attached.touch()
    }
  }

  private closeAll(): void {
    this.attached.cancel()
    this.watching?.close()
    this.watching = undefined
    for (const watch of this.worktrees.values()) watch?.close()
    this.worktrees.clear()
    this.marks.clear()
  }

  dispose(): void {
    this.closed = true
    this.closeAll()
  }
}
