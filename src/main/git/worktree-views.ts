/**
 * Die zuletzt gemeldeten Worktrees je Beobachter (einer je Umgebung), mit den Pfaden
 * aus `git status`: für das Board (worktree-management/12) und den Wächter des
 * Autopilots (always-on-agents/04). `createWorktrees` in `worktree-watch.ts`
 * meldet hier, was die Beobachter sehen.
 */
import type { ViewWithChanges } from '../../shared/workflow/worktree-tickets'
import type { Disposable } from '../ports/disposable'
import { createStateSource } from '../page/state-source'

export function createWorktreeViews<Owner>() {
  const shown = new Map<Owner, { environmentPath: string; views: ViewWithChanges[]; incomplete?: true | undefined }>()
  /** Wer erfährt, dass sich die gemeldeten Worktrees einer Umgebung geändert haben. */
  const listeners = createStateSource<[environmentPath: string]>()

  return {
    /**
     * Die zuletzt gemeldeten Worktrees der Umgebung, mit den Pfaden, die
     * `git status` darin nennt; leer, solange ihr niemand folgt.
     */
    viewsOf(environmentPath: string): readonly ViewWithChanges[] {
      const seen = new Map<string, ViewWithChanges>()
      for (const entry of shown.values()) {
        if (entry.environmentPath !== environmentPath) continue
        for (const view of entry.views) if (!seen.has(view.path)) seen.set(view.path, view)
      }
      return [...seen.values()]
    },

    /** Sind die Worktrees der Umgebung schon gelesen, auch eine leere Liste? Vorher sagt `viewsOf` nichts. */
    hasViews(environmentPath: string): boolean {
      return [...shown.values()].some((entry) => entry.environmentPath === environmentPath)
    },

    /** Fehlt in `viewsOf` ein bekannter Worktree, nur weil Git nicht jeden nannte (worktree-management/36)? */
    viewsIncomplete(environmentPath: string): boolean {
      return [...shown.values()].some((entry) => entry.environmentPath === environmentPath && entry.incomplete)
    },

    /** Der neue Stand eines Beobachters; `undefined`: Er beobachtet nicht mehr. */
    setViews(owner: Owner, environmentPath: string, views: ViewWithChanges[] | undefined, incomplete?: true): void {
      if (views) shown.set(owner, { environmentPath, views, incomplete })
      else if (!shown.delete(owner)) return
      listeners.emit(environmentPath)
    },

    /** Meldet jede Änderung der Worktrees einer Umgebung, auch wenn ihr niemand mehr folgt. */
    onViewsChanged(listener: (environmentPath: string) => void): Disposable {
      return listeners.on(listener)
    }
  }
}
