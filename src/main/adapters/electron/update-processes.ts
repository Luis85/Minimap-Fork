/** Die zu dieser Electron-Instanz gehörenden Prozesse, einschließlich GPU und Netzwerkdienst (updates/03). */
import { app } from 'electron'

export function ownUpdateProcesses(): readonly number[] {
  return app.getAppMetrics().map(({ pid }) => pid)
}
