/**
 * Der Behälter für die Beiträge der Erweiterungen und der Tray der App im Zusammenbau (erweiterungen/05): Beenden,
 * Hintergrund, Sessions, offene Ordner und Tray fragen nur den Behälter. Die Haupt-Teile melden sich mit ihren
 * Routen an (`startMainPlugins`), die Inbox bis Ticket 08 in `inbox-lifecycle.ts`.
 */
import type { AbsolutePath } from '../../shared/brands'
import { app } from '../../shared/contract/app'
import { createPluginContributions } from '../ipc/plugins/contributions'
import type { Broadcast } from '../page/publish'
import type { AppTray } from '../ports/app-tray'
import type { Disposable } from '../ports/disposable'
import type { Logger } from '../ports/logger'
import { createAppTray, type TrayParts } from './tray-parts'

export function composeContributions(
  log: Pick<Logger, 'error'>,
  port: AppTray | undefined,
  parts: Omit<TrayParts, 'sections' | 'arrived'>,
  broadcast: Broadcast
) {
  const contributions = createPluginContributions(log)
  // Der Tray der App (ADR 0025, app-rahmen/78); er steht ab `ready` bis zum Abbau.
  // Kommt das Symbol später (Linux, app-rahmen/81), fragen Erweiterungen und Einstellungen erneut.
  const tray = createAppTray(port, {
    ...parts,
    sections: contributions.tray,
    arrived() {
      contributions.trayArrived()
      broadcast(app.trayAvailableChanged, true)
    }
  })
  /** Ein Ordner öffnet: die Beiträge je Ordner, dazu „Zeigen“ im Tray. */
  function environmentOpened(root: AbsolutePath): Disposable {
    const opened = contributions.environmentOpened(root)
    // Das Fenster steht schon in der Liste, beim Schließen ist es schon heraus.
    tray.refresh()
    return {
      dispose() {
        opened.dispose()
        tray.refresh()
      }
    }
  }
  return { contributions, tray, environmentOpened }
}
