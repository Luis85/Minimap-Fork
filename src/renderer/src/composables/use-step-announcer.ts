/**
 * Sagt im Live-Bereich des Fensters (`announce`) an, wenn der Schritt des offenen
 * Worktrees wechselt (worktree-management/33, WCAG 4.1.3): „karte-12: Aufräumen“.
 * Still bleiben das erste Lesen, der Wechsel des Worktrees und derselbe Schritt,
 * der nur gesperrt oder wieder frei ist.
 */
import { watch } from 'vue'
import { worktreeName, type WorktreeOwner } from '../../../shared/git/worktrees'
import { useWorkflowStateStore } from '../stores/workflow-state'
import { useWorktreesStore } from '../stores/worktrees'
import { announce } from './use-announcer'
import { useMessages } from './use-i18n'
import { useWorktreeActions } from './use-worktree-actions'

/** `hidden`: Die Ansicht steht hinter einer Session oder Seite; dann wird nichts angesagt und nichts nachgeholt. */
export function useStepAnnouncer(shown: () => { path: string | null } | undefined, hidden: () => boolean): void {
  const t = useMessages()
  const store = useWorktreesStore()
  const workflow = useWorkflowStateStore()
  const { actionsOf } = useWorktreeActions()

  /** Ein Worktree mit Ticket hat erst einen Schritt, wenn auch das Board gelesen ist. */
  const boardRead = (owner: WorktreeOwner): boolean =>
    owner.kind !== 'ticket' || !!(workflow.snapshot && workflow.config)

  /** Der Schritt, wie er feststeht; `undefined`, solange er es nicht tut. */
  function settled(path: string | null | undefined): { id?: string; label?: string } | undefined {
    const worktree = store.worktrees.find((one) => one.path === path)
    if (!worktree?.state || !boardRead(worktree.owner)) return undefined
    const { step } = actionsOf(worktree)
    return step ? { id: step.id, label: step.label } : {}
  }

  let last: { path: string | null | undefined; step: ReturnType<typeof settled> } | undefined
  watch(
    () => ({ path: shown()?.path, step: settled(shown()?.path) }),
    ({ path, step }) => {
      const before = last?.path === path ? last?.step : undefined
      last = { path, step: step ?? before }
      if (!path || !step || !before || before.id === step.id || hidden()) return
      announce(t.value.sidebar.worktreeList.stepChanged(worktreeName(path), step.label))
    },
    { immediate: true }
  )
}
