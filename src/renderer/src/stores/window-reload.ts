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
  let confirmed: { current: boolean; revoke?: () => void } | undefined
  let asking = false

  /** Stellt die angemeldeten Fragen und ruft dann `call`; nach „Abbrechen“ nicht und `undefined`. */
  async function afterQuestions<T>(call: () => Promise<T>): Promise<T | undefined> {
    if (asking) return undefined
    asking = true
    const approval: NonNullable<typeof confirmed> = { current: true }
    const withdraw = (): void => {
      approval.current = false
      approval.revoke?.()
    }
    try {
      if (!(await guards.confirmReload(withdraw)) || !approval.current) return undefined
      confirmed = approval
      return await call()
    } finally {
      confirmed = undefined
      asking = false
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
      async (revoke, acknowledge, reloads) => {
        if (!reloads) return true
        if (confirmed) {
          confirmed.revoke = revoke
          return confirmed.current
        }
        // Solange die eigene Frage noch steht, darf ein anderer Auftrag ihr nicht vorgreifen.
        if (asking) return false
        acknowledge()
        return guards.confirmReload(revoke)
      },
      // Beim Schließen fragt danach niemand, etwa nach Zeichnungen auf Seiten (app-whiteboards, Entscheidung 8).
      () => false,
      'revokes'
    )
  ])

  return { afterQuestions, reload, follow }
})
