import { defineStore } from 'pinia'
import type { RunnableCommandId } from '../../../shared/app-menu-commands'
import { api } from '../app/api'

/**
 * Befehle des App-Menüs, ausgelöst in der Oberfläche statt im Menü (suche/02): Sie
 * laufen im Hauptprozess über dieselben Handler wie Menü und Kürzel.
 */
export const useAppCommandsStore = defineStore('app-commands', () => {
  /** Ein Befehl mit `window: true` kommt als `app.commandRequested` zurück ans Fenster. */
  const run = (id: RunnableCommandId): void => api.app.runCommand(id)
  return { run }
})
