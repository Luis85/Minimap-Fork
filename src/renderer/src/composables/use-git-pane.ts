import { computed } from 'vue'
import type { PaneId } from '../../../shared/pane'
import { useViewStore } from '../stores/view'
import { useOverlayEscape } from './use-overlay-escape'
import { usePaneHandle } from './use-pane-handle'

/** Git-Felder teilen sich Ziehgriff, Fokusmarkierung und Rückkehr mit Esc. */
export function useGitPane(pane: () => PaneId) {
  const view = useViewStore()
  const handle = usePaneHandle(pane)
  useOverlayEscape(pane)
  const active = computed(() => view.isSplit && view.activePane === pane())
  return { handle, active }
}
