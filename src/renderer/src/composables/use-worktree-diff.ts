import type { WorktreeDiffTarget } from '../../../shared/git/worktree-diff'
import { useViewStore } from '../stores/view'
import { useShowAlone } from './use-show-alone'

/** Öffnet den Diff einer Datei über der Ansicht eines Worktrees oder der Vorschau, mit dem Fokus darin (worktree-management/30). */
export function useWorktreeDiff() {
  const view = useViewStore()
  const { focus } = useShowAlone()
  return {
    async open(target: WorktreeDiffTarget): Promise<void> {
      if (await view.showOverlay({ kind: 'worktreeDiff', target })) await focus()
    }
  }
}
