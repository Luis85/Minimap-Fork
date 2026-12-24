/**
 * „Im Editor öffnen“ auf der leeren Fläche (gemeinsames-system.md, Entscheidung 5): erst speichern, dann übernimmt der
 * Editor die Datei, und erst danach schließt die Fläche. Den Editor bringt eine Erweiterung mit (`boardEditor`).
 */
import { nextTick, shallowRef } from 'vue'
import { useEnvironmentStore } from '../stores/environment'
import { usePluginSlotsStore } from '../stores/plugin-slots'
import { BLANK_PAGE, useWhiteboardStore } from '../stores/whiteboard'
import type { WhiteboardFilesAccess } from './use-whiteboard-files'

export function useWhiteboardToEditor({ save }: Pick<WhiteboardFilesAccess, 'save'>) {
  const store = useWhiteboardStore()
  const slots = usePluginSlotsStore()
  const environments = useEnvironmentStore()
  /** Von der Wahl bis zur Antwort des Editors. */
  const opening = shallowRef(false)

  /** `true`: Die Datei steht im Editor. */
  async function handOver(): Promise<boolean> {
    const stillHere = environments.staysHere()
    const drawing = store.drawingAt(BLANK_PAGE)
    if (!(await save()) || !stillHere() || !drawing.saved) return false
    const { path, name } = drawing.saved.file
    try {
      return (await slots.boardEditor?.({ path, name })) ?? false
    } catch {
      // Der Editor lädt nach; fehlt sein Teil, bleibt die Fläche.
      drawing.problem = 'failed'
      return false
    }
  }

  async function openInEditor(): Promise<void> {
    if (opening.value) return
    opening.value = true
    const opened = await handOver().finally(() => (opening.value = false))
    if (!opened) return
    store.close()
    // Die gesperrte Fläche hatte den Fokus schon nicht mehr und gibt ihn darum nicht selbst zurück.
    await nextTick()
    store.returnFocus()
  }

  return { opening, openInEditor }
}
