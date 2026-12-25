/**
 * Das Neuladen dieses Fensters, das geladenen Code von Erweiterungen beendet (erweiterungen/96, E272, E273): „Fenster
 * neu laden“ und die Frage nach Zeichnungen auf Seiten davor. Nach Dateien, Canvas und dem leeren Whiteboard fragt der
 * Hauptprozess über den Weg des Schließens (`editing.follow`). Zeichnungen auf Seiten lässt das Schließen ohne Frage
 * gehen (app-whiteboards, Entscheidung 8); vor dem Neuladen fragt sie dieser Store, denn dort will der Nutzer bleiben.
 */
import { defineStore } from 'pinia'
import { api } from '../app/api'
import { m } from '../composables/use-i18n'
import { reportError } from '../errors/report-error'
import { isUnsaved } from '../whiteboard/page-file'
import { useEditingStore } from './editing'
import { BLANK_PAGE, useWhiteboardStore } from './whiteboard'

export const useWindowReloadStore = defineStore('window-reload', () => {
  const editing = useEditingStore()
  const whiteboard = useWhiteboardStore()

  /** `true`: Keine Zeichnung auf einer Seite ginge verloren, oder der Nutzer verwirft sie. */
  async function confirmDrawings(): Promise<boolean> {
    // Über die leere Fläche entscheidet der Nutzer, bevor sie schließt; danach steht nur noch ihr Rest da.
    const blank = whiteboard.drawingOf(BLANK_PAGE)
    if (!whiteboard.everyDrawing().some((drawing) => drawing !== blank && isUnsaved(drawing))) return true
    const { discard, cancel } = m().files.editing
    const { message, detail } = m().whiteboard.reloadQuestion
    const choice = await editing.ask({
      message,
      detail,
      choices: [
        { id: 'discard', label: discard },
        { id: 'cancel', label: cancel }
      ],
      defaultId: 'cancel',
      cancelId: 'cancel'
    })
    return choice === 'discard'
  }

  /** „Fenster neu laden“: Der Hauptprozess fragt nach dem übrigen Ungespeicherten und lädt neu. */
  async function reload(): Promise<void> {
    if (!(await confirmDrawings())) return
    await api.userExtensions.reloadWindow().catch((error: unknown) => reportError('Fenster neu laden', error))
  }

  return { confirmDrawings, reload }
})
