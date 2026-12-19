/**
 * Die verknüpften Worktrees einer Umgebung für die Ereignisse `git.*` (architecture/131): aus dem, was der Beobachter
 * der Worktrees ohnehin meldet (`onViewsChanged`, je Blick `git worktree list` und `git status`), ohne eigene Abfrage.
 * Die Sicht nennt Branch und Commit; Zustand und Upstream eines Worktrees liest er nicht so, wie die Ereignisse sie
 * brauchen (Konflikt, laufende Operation), darum melden verknüpfte Worktrees nur `git.branch-changed` und
 * `git.head-moved`. Die Kennung ist der Name des Worktrees unter `.git/worktrees/`, nie sein Pfad: Der kann außerhalb
 * der Umgebung liegen.
 */
import path from 'node:path'
import * as v from 'valibot'
import type { AbsolutePath } from '../../../../shared/brands'
import { environment as environmentSchema } from '../../../../shared/contract/events/define'
import { checkoutIdOf, type CheckoutFacts } from '../../../../shared/git/checkout-facts'
import { locateGit } from '../../../../shared/git/git-location'
import type { Worktrees } from '../../../git'
import type { Disposable } from '../../../ports/disposable'
import type { GitFiles } from '../../../ports/git-files'
import type { GitEvents } from './events'

type WorktreeViews = Pick<Worktrees, 'viewsOf' | 'hasViews' | 'onViewsChanged'>

export function followLinkedCheckouts(
  worktrees: WorktreeViews,
  files: GitFiles,
  events: Pick<GitEvents, 'linked'>
): Disposable {
  /** Die Kennung je Ordner, einmal gelesen. */
  const ids = new Map<string, Promise<string>>()
  /** Je Umgebung ein Blick nach dem anderen: Das Lesen der Kennung ist asynchron. */
  const queues = new Map<AbsolutePath, Promise<void>>()
  let disposed = false

  const idOf = (folder: string): Promise<string> => {
    const known = ids.get(folder)
    if (known) return known
    const read = locateGit(folder, files, path).then(
      (found) => (found?.gitDir ? checkoutIdOf(found.gitDir) : ''),
      () => ''
    )
    ids.set(folder, read)
    return read
  }

  async function report(environment: AbsolutePath): Promise<void> {
    if (disposed) return
    if (!worktrees.hasViews(environment)) return events.linked(environment, undefined)
    const views = worktrees.viewsOf(environment)
    const checkouts: CheckoutFacts[] = []
    for (const view of views) {
      if (view.state?.kind === 'missing') continue
      const checkout = await idOf(view.path)
      // Ohne Namen ist es kein verknüpfter Worktree; den Hauptordner meldet der Wächter des Checkouts.
      if (checkout) checkouts.push({ checkout, branch: view.branch ?? '', head: view.head ?? null })
    }
    if (!disposed) events.linked(environment, checkouts)
  }

  const listening = worktrees.onViewsChanged((environmentPath) => {
    const parsed = v.safeParse(environmentSchema, environmentPath)
    if (!parsed.success || disposed) return
    const environment = parsed.output
    // Was scheitert, kommt mit dem nächsten Blick des Beobachters wieder.
    const next = (queues.get(environment) ?? Promise.resolve()).then(() => report(environment)).catch(() => undefined)
    queues.set(environment, next)
    void next.finally(() => {
      if (queues.get(environment) === next) queues.delete(environment)
    })
  })

  return {
    dispose() {
      disposed = true
      listening.dispose()
      ids.clear()
    }
  }
}
