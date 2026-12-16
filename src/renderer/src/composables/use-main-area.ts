import { computed, watch } from 'vue'
import { isSimplePage } from '../frame/pages'
import { isFullscreen } from '../frame/workspace-view'
import type { useDialogsStore } from '../stores/dialogs'
import type { useViewStore } from '../stores/view'

type View = Pick<
  ReturnType<typeof useViewStore>,
  'layout' | 'newSessionShown' | 'page' | 'arrangement' | 'detail' | 'activeTerminal' | 'activeReading' | 'navigate'
>

/**
 * Was den Hauptbereich der Umgebung füllt (technik/249): Raster oder Archiv, eine Anordnung, eine
 * Seite oder ein Vollbild. Der Dialog „Neue Session“ liegt über dem Raster; eine Liste statt des
 * Rasters weicht dafür. Die Ansicht reicht die Stores herein.
 */
export function useMainArea(view: View, dialogs: Pick<ReturnType<typeof useDialogsStore>, 'open'>) {
  /** Der Dialog „Neue Session“ liegt über dem Raster. */
  const newSessionOpen = computed(() => dialogs.open?.kind === 'new-session')
  /** Etwas anderes füllt den Hauptbereich statt Raster oder Archiv. */
  const fullscreen = computed(() => isFullscreen(view))
  const overviewHidden = computed(() => fullscreen.value || !!view.page)
  const showLayout = computed(() => !!(view.arrangement || view.detail))
  /** Die Session des aktiven Feldes, im Session-Baum hervorgehoben. */
  const activeContextSessionId = computed(() => view.activeTerminal ?? view.activeReading)

  // Der Dialog liegt über dem Raster; eine Liste statt des Rasters geht dafür.
  watch(newSessionOpen, (open) => {
    if (open && isSimplePage(view.page)) void view.navigate({ type: 'grid' })
  })

  return { newSessionOpen, fullscreen, overviewHidden, showLayout, activeContextSessionId }
}
