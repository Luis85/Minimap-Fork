/**
 * Das Neuladen dieses Fensters, das geladenen Code von Erweiterungen beendet (erweiterungen/96, E272, E273): „Fenster
 * neu laden“ und die Fragen davor. Nach Dateien, Canvas und dem leeren Whiteboard fragt der Hauptprozess über den Weg
 * des Schließens (`editing.follow`). Wonach das Schließen nicht fragt, etwa Zeichnungen auf Seiten, melden die Bereiche
 * selbst an (`addReloadCheck` in `stores/editing.ts`): Der Rahmen kennt sie nicht (ADR 0060). Fragt der Hauptprozess
 * dieses Fenster, weil ein anderes alle neu lädt (erweiterungen/97), stellt es dieselben Fragen (`follow`).
 */
import { defineStore } from 'pinia'
import { api } from '../app/api'
import { followOnce } from '../composables/use-followers'
import { reportError } from '../errors/report-error'
import { useLeaveGuardsStore } from './leave-guards'

export const useWindowReloadStore = defineStore('window-reload', () => {
  const guards = useLeaveGuardsStore()

  /** Dieses Fenster hat gerade selbst gefragt; der Hauptprozess fragt es gleich nach dem Rest. */
  let confirmed = false

  /** Stellt die angemeldeten Fragen und ruft dann `call`; nach „Abbrechen“ nicht und `undefined`. */
  async function afterQuestions<T>(call: () => Promise<T>): Promise<T | undefined> {
    if (!(await guards.confirmReload())) return undefined
    confirmed = true
    try {
      return await call()
    } finally {
      confirmed = false
    }
  }

  /** „Fenster neu laden“: Der Hauptprozess fragt nach dem übrigen Ungespeicherten und lädt neu. */
  async function reload(): Promise<void> {
    await afterQuestions(() => api.userExtensions.reloadWindow()).catch((error: unknown) =>
      reportError('Fenster neu laden', error)
    )
  }

  /** Fragt vor einem Neuladen, das ein anderes Fenster auslöste. */
  const follow = followOnce(() => [
    guards.addLeaveCheck(
      async (_revoke, acknowledge, reloads) => {
        if (!reloads || confirmed) return true
        acknowledge()
        return guards.confirmReload()
      },
      // Beim Schließen fragt danach niemand, etwa nach Zeichnungen auf Seiten (app-whiteboards, Entscheidung 8).
      () => false
    )
  ])

  return { afterQuestions, reload, follow }
})
