/**
 * Ob sich in einem Ordner mit Akten seit dem letzten Lesen etwas getan haben kann (performance/18). Ein Handy mit offener
 * Seite fragt alle paar Sekunden; ohne das läse jeder Abruf die Akten aller Worktrees neu.
 *
 * Beobachtet wird nur, solange jemand liest. Jeder Ordner bekommt am Verteiler seine eigene Wurzel: Am Wächter seines
 * Worktrees hinge auch das Backlog, und das läse er für die Akten noch einmal ganz ein.
 */
import { join } from 'node:path'
import type { AbsolutePath, EntryPath } from '../../shared/brands'
import type { Disposable } from '../ports/disposable'
import { watchApart, type FileWatch, type FileWatcher, type WatchEvent } from '../ports/file-watcher'

/** So lange beobachtet es einen Ordner, nach dem niemand mehr fragt. */
export const IDLE_MS = 5 * 60_000

/** Ein anderer Stand, sobald sich im Ordner etwas getan haben kann; `undefined`: Niemand weiß es. */
export type FolderStand = object | undefined

export interface RecordFolders {
  /** Der Stand des Ordners im Augenblick der Frage. Vor dem Lesen fragen, dann gehört, was danach geschieht, nicht dazu. */
  standOf(root: AbsolutePath): FolderStand
  /** Beobachtet den Ordner ab jetzt; tut es das schon, bleibt es dabei. */
  follow(root: AbsolutePath, folder: EntryPath): void
  /** Beobachtet ihn nicht mehr: Er ist weg, oder der Wächter hängt an einem anderen Ordner, der vorher dort lag. */
  unfollow(root: AbsolutePath): void
}

interface Followed {
  watch: FileWatch
  stand: FolderStand
  asked: number
}

export function watchRecordFolders(
  watcher: FileWatcher,
  now: () => number = () => performance.now()
): RecordFolders & Disposable {
  const followed = new Map<AbsolutePath, Followed>()
  let sweeping: NodeJS.Timeout | undefined
  let disposed = false

  function unfollow(root: AbsolutePath): void {
    followed.get(root)?.watch.close()
    followed.delete(root)
  }

  function sweep(): void {
    for (const [root, { asked }] of followed) if (now() - asked >= IDLE_MS) unfollow(root)
    sweeping = undefined
    plan()
  }
  function plan(): void {
    if (followed.size) sweeping ??= setTimeout(sweep, IDLE_MS).unref()
  }

  return {
    standOf(root) {
      const one = followed.get(root)
      if (one) one.asked = now()
      return one?.stand
    },
    follow(root, folder) {
      // Ein Lesen, das beim Abschalten noch lief, hängt nichts mehr an.
      if (disposed || followed.has(root)) return
      const path = join(root, folder)
      const heard = ({ kind }: WatchEvent): void => {
        const one = followed.get(root)
        // Nach einem Fehler hängt der Wächter neu an und meldet dann `rescan`; bis dahin ist nichts bekannt.
        if (one && (kind !== 'touched' || one.stand)) one.stand = kind === 'error' ? undefined : {}
      }
      const watch = watchApart(watcher, path, path, { depth: 0 }, heard)
      followed.set(root, { watch, stand: undefined, asked: now() })
      plan()
    },
    unfollow,
    dispose() {
      disposed = true
      clearTimeout(sweeping)
      for (const root of followed.keys()) unfollow(root)
    }
  }
}
