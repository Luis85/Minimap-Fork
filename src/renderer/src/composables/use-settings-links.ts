import { effectScope, watch } from 'vue'
import { useDragStore } from '../stores/drag'
import { useDrawerStore } from '../stores/drawer'
import { useViewStore } from '../stores/view'
import { useWorkflowDialogsStore } from '../stores/workflow-dialogs'
import { useWorkflowStateStore } from '../stores/workflow-state'
import { useSidebarActions } from './use-sidebar-actions'

/**
 * Die Verweise der Gruppe „Dieser Ordner“ auf der Seite Einstellungen (app-rahmen/75,
 * Entscheidung 24): Die Felder bleiben, wo sie sind; die Verweise öffnen sie.
 */
export function useSettingsLinks() {
  const actions = useSidebarActions()
  const mainView = useViewStore()
  const drawer = useDrawerStore()
  const drag = useDragStore()
  const state = useWorkflowStateStore()
  const workflowDialogs = useWorkflowDialogsStore()

  /** Der Dialog „Workflow konfigurieren“, wenn die Konfiguration da ist, wie im Kopf des Feature Backlogs. */
  const showConfig = (): boolean => !!state.config && workflowDialogs.show({ kind: 'config' })

  return {
    /** Der Abschnitt Autopilot der Seite Einstellungen (app-rahmen/89); früher der Reiter im Dialog. */
    autopilot(): void {
      void actions.settings('autopilot')
    },
    /**
     * Das Feature Backlog, dann „Workflow konfigurieren“, sobald `board.config` geladen ist.
     * Die Seite Einstellungen geht dabei, darum wartet ein eigener Scope; er endet mit dem
     * Dialog oder sobald das Feature Backlog nicht mehr steht.
     */
    async workflow(): Promise<void> {
      drawer.close()
      drag.closePicker()
      if (!(await mainView.navigate([{ type: 'park' }, { type: 'features' }])) || showConfig()) return
      const scope = effectScope(true)
      scope.run(() =>
        watch(
          () => [state.config, mainView.page] as const,
          ([, page]) => {
            if (page !== 'features' || showConfig()) scope.stop()
          }
        )
      )
    }
  }
}
