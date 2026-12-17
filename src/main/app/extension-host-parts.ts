/**
 * Der Erweiterungs-Host-Prozess im Zusammenbau (erweiterungen/12, Q12, Q23, ADR 0024): der Adapter
 * (`extensionHostIpc`, aus `AppParts.extensionHost`), die Aufsicht (`createExtensionHost`) und `router.serve` mit
 * demselben Build für Kern und Host. Hier statt in `compose.ts`, damit der Zusammenbau nur wenige Zeilen braucht.
 *
 * - `start` (nach den Routen) nimmt Verbindungen an und liest die Nutzerdaten; der Host startet, sobald der Lader
 *   Haupt-Teile kennt, und gleicht ab, wenn sich der Schalter `disabledPlugins` ändert. Ohne `AppParts.extensionHost`
 *   (Tests) startet nie einer.
 * - Neu starten (Q23): Der Neustart ist ein Schritt beim Beenden (`Shutdown`), damit er nur kommt, wenn die App über
 *   den Ablauf zum Beenden wirklich endet (Rückfrage bei laufenden Sessions).
 */
import { userExtensions as userExtensionsContract } from '../../shared/contract/user-extensions'
import type { HostInfo } from '../../shared/host'
import type { AppFiles } from '../host'
import type { AppLanguage } from '../i18n'
import type { ExtensionHostIpc } from '../adapters/electron/extension-host-port'
import { createExtensionHost, type ExtensionHost } from '../ipc/plugins/extension-host'
import type { UserExtensions } from '../ipc/plugins/user-extensions'
import type { HostRoutes } from '../ipc/routes/user-extensions'
import type { AppRouter } from '../ipc/sender'
import type { Broadcast } from '../page/publish'
import type { ConnectionScopes } from '../page/connection-scope'
import type { Disposable } from '../ports/disposable'
import type { Logger } from '../ports/logger'
import type { Settings } from '../settings'
import type { Shutdown } from './lifecycle'

/** Was die App von außen für den Host bekommt (`AppParts.extensionHost`). */
export interface ExtensionHostAppParts {
  /** Der Adapter zum `utilityProcess` mit dem gebauten Einstieg. */
  ipc: ExtensionHostIpc
  /** Gestartet mit `--safe-mode` (Q23). */
  safeMode: boolean
  /** Merkt einen neuen Start vor, mit oder ohne Erweiterungen; er beginnt, wenn die App endet. */
  relaunch(safeMode: boolean): void
}

interface Options {
  parts: ExtensionHostAppParts | undefined
  router: AppRouter
  /** Kern und Host nennen denselben Build: die Version der App. */
  appFiles: Pick<AppFiles, 'info'>
  /** Mit der Sprache, was der Host mit `welcome` bekommt (`Boot`); gelesen beim Start, wenn sie feststeht. */
  platform: Pick<HostInfo, 'id'>
  language: Pick<AppLanguage, 'chosenLanguage'>
  scopes: Pick<ConnectionScopes, 'endScopeOf'>
  userExtensions: Pick<UserExtensions, 'list' | 'mainParts'>
  settings: Pick<Settings, 'get' | 'onSet'>
  broadcast: Broadcast
  log: Pick<Logger, 'error' | 'info'>
  /** Beendet die App über den Ablauf zum Beenden (`quitFlow.request`). */
  quit(): void
}

/** Die Aufsicht mit den Routen dazu, der Start nach den Routen und der Neustart als Schritt beim Beenden. */
export function extensionHostParts(
  options: Options
): Disposable & Shutdown & { host: ExtensionHost & HostRoutes; start(): void } {
  const { parts, router, settings, userExtensions } = options
  const build = options.appFiles.info().version
  const host = createExtensionHost({
    start: () => (parts ? parts.ipc.start(build) : { dispose() {}, onExit() {} }),
    parts: async () => (parts ? userExtensions.mainParts() : []),
    disabled: () => settings.get('disabledPlugins'),
    safeMode: parts?.safeMode ?? false,
    notify: (id, reason) => options.broadcast(userExtensionsContract.disabled, { id, reason }),
    log: options.log
  })
  let served: Disposable | undefined
  const unsubscribe = settings.onSet((key) => {
    if (key === 'disabledPlugins') void host.refresh()
  })
  let relaunch: boolean | undefined
  return {
    host: {
      ...host,
      restart(safeMode) {
        relaunch = safeMode
        options.quit()
      }
    },
    start() {
      if (!parts) return
      const boot = { host: { id: options.platform.id }, language: options.language.chosenLanguage() }
      served = router.serve(parts.ipc, { build, boot, scopes: options.scopes, opened: host.opened })
      void userExtensions.list().then(() => host.refresh())
    },
    name: 'extensions.relaunch',
    shutdown() {
      if (relaunch !== undefined) parts?.relaunch(relaunch)
    },
    dispose() {
      unsubscribe()
      served?.dispose()
      host.dispose()
    }
  }
}
