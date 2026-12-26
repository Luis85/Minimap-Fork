/**
 * Das Neuladen dieses Fensters, das geladenen Code von Erweiterungen beendet (erweiterungen/96, E272, E273): „Fenster
 * neu laden“ und die Fragen davor. Nach Dateien, Canvas und dem leeren Whiteboard fragt der Hauptprozess über den Weg
 * des Schließens (`editing.follow`). Wonach das Schließen nicht fragt, etwa Zeichnungen auf Seiten, melden die Bereiche
 * selbst an (`addReloadCheck` in `stores/editing.ts`): Der Rahmen kennt sie nicht (ADR 0060).
 */
import { defineStore } from 'pinia'
import { api } from '../app/api'
import { reportError } from '../errors/report-error'
import { useLeaveGuardsStore } from './leave-guards'

export const useWindowReloadStore = defineStore('window-reload', () => {
  const guards = useLeaveGuardsStore()

  /** `true`: Nichts Angemeldetes ginge verloren, oder der Nutzer verwirft es. */
  const confirmReload = (): Promise<boolean> => guards.confirmReload()

  /** „Fenster neu laden“: Der Hauptprozess fragt nach dem übrigen Ungespeicherten und lädt neu. */
  async function reload(): Promise<void> {
    if (!(await confirmReload())) return
    await api.userExtensions.reloadWindow().catch((error: unknown) => reportError('Fenster neu laden', error))
  }

  return { confirmReload, reload }
})
