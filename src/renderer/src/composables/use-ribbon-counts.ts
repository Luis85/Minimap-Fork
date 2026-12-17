import { computed, type ComputedRef } from 'vue'
import { areaCounts, ribbonBadges, type AreaCounts } from '../frame/ribbon-counts'
import type { RibbonArea } from '../../../shared/ribbon-areas'
import { usePluginSlotsStore } from '../stores/plugin-slots'
import { useSessionsStore } from '../stores/sessions'
import { useStudioStore } from '../stores/studio'
import { useViewStore } from '../stores/view'
import { useWorkflowNavigationStore } from '../stores/workflow-navigation'
import { useWorkflowRunsStore } from '../stores/workflow-runs'
import { useWorkflowStateStore } from '../stores/workflow-state'
import { useWorktreesStore } from '../stores/worktrees'
import { visibleFeatures } from '../workflow/feature-list'

/**
 * Die Zähler des Ribbons aus den Stores (app-rahmen/69): Wort je Bereich und die Zahl
 * auf dem Symbol bei Sessions und den Bereichen der Erweiterungen (etwa der Inbox) (`ribbonCount`, Store `plugin-slots`). Die Regel steht rein in `frame/ribbon-counts.ts`;
 * hier kommen die Quellen dazu, ungefiltert (Entscheidung 10).
 */
export function useRibbonCounts(): {
  counts: ComputedRef<AreaCounts>
  badges: ComputedRef<Partial<Record<RibbonArea, number>>>
} {
  const sessions = useSessionsStore()
  const board = useWorkflowStateStore()
  const navigation = useWorkflowNavigationStore()
  const runs = useWorkflowRunsStore()
  const view = useViewStore()
  const worktrees = useWorktreesStore()
  const studio = useStudioStore()
  const slots = usePluginSlotsStore()

  const sources = computed(() => ({
    sessions: sessions.sessions,
    features: visibleFeatures(board.features, navigation.showSunset).length,
    runs: runs.active.length,
    panes: view.arrangementPanes.length,
    worktrees: worktrees.worktrees.length,
    prototypes: studio.prototypes.length,
    openNotes: studio.prototypes.reduce((sum, entry) => sum + entry.openNotes, 0),
    plugins: slots.counts
  }))
  return { counts: computed(() => areaCounts(sources.value)), badges: computed(() => ribbonBadges(sources.value)) }
}
