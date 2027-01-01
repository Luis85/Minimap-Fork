/** Die zu dieser Electron-Instanz gehörenden Prozesse, einschließlich GPU und Netzwerkdienst (updates/03). */
import { app, dialog } from 'electron'

export function ownUpdateProcesses(): readonly number[] {
  return app.getAppMetrics().map(({ pid }) => pid)
}

/** In will-quit gibt es kein Fenster mehr. Der Hinweis schließt mit dem Ende der Prüfung. */
export async function updateWait(message: string, signal: AbortSignal) {
  await dialog.showMessageBox({ type: 'info', message, signal })
}
