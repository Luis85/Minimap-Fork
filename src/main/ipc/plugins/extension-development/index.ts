/**
 * Haupt-Teil der Erweiterungs-Entwicklung (erweiterungen/32): Er baut den Entwicklermodus (`./development.ts`) aus
 * Teilen des Kerns, gibt dem Fenster seine Routen und bietet die Ausnahme von der Vertrauensfrage als Fähigkeit
 * `trust-exemption` an (nur Kern, Entscheidung 4). Ist er aus, gibt es keinen Anbieter, und der Lader fragt für jeden
 * Ordner wieder (`exemptOf`); den Wechsel meldet das Register (`onChange`), ohne Neustart.
 *
 * Grenze: Der Werkzeugsatz „extensions“ (Gateway, MCP-Prozess) bleibt bis zur Fähigkeit `session-tools` im Kern; er
 * fragt dieselbe Fähigkeit nach dem Ordner (`folder`) und antwortet ohne Anbieter `switched-off`.
 */
import { pathPlatformFor } from '../../../../shared/path-containment'
import { extensionDevelopmentPlugin } from '../../../../shared/plugins/extension-development'
import type { AppData } from '../../../ports/app-data'
import type { AppFiles } from '../../../host'
import type { EnvironmentFiles } from '../../../ports/environment-files'
import type { HostPlatform } from '../../../ports/host-platform'
import type { DialogHost } from '../../../ports/host-dialog'
import type { WindowRegistry } from '../../../ports/window-registry'
import type { HostRoutes } from '../../routes/user-extensions'
import type { CoreContext } from '../core-context'
import { defineMainPlugin } from '../define'
import type { UserExtensions } from '../user-extensions'
import { createExtensionDevelopment, type ExtensionDevelopment } from './development'
import { routeExtensionDevelopment } from './routes'

/** Was der Teil aus dem Zusammenbau braucht (`core`); `routeAll` prüft beim Übersetzen, dass `RouteDependencies` es hat. */
interface DevelopmentCore {
  appData: Pick<AppData, 'read' | 'setKey'>
  appFiles: Pick<AppFiles, 'file'>
  files: Pick<EnvironmentFiles, 'readText'>
  platform: Pick<HostPlatform, 'id'>
  registry: Pick<WindowRegistry, 'environmentOf'>
  system: { dialog: Pick<DialogHost, 'chooseFolder'> }
  userExtensions: Pick<UserExtensions, 'exemptionChanged'>
  extensionHost: Pick<HostRoutes, 'refresh'>
}

type Context = CoreContext<DevelopmentCore, Record<never, never>, typeof extensionDevelopmentPlugin>

export const extensionDevelopmentMain = defineMainPlugin(extensionDevelopmentPlugin, {
  provides: ({ core }: Context): ExtensionDevelopment => {
    const platform = pathPlatformFor(core.platform.id)
    return createExtensionDevelopment({
      data: core.appData,
      files: core.files,
      userFolder: core.appFiles.file('extensions'),
      platform
    })
  },
  routes: (router, { core }, { provided }) => ({
    extensionDevelopment: routeExtensionDevelopment(router, provided, core.registry, core.system.dialog, () => {
      // Der neue Ordner gilt sofort; die Fenster lesen die Liste danach neu (`changed` im Store).
      core.userExtensions.exemptionChanged()
      void core.extensionHost.refresh()
    })
  }),
  capabilities: {
    'trust-exemption': ({ provided }) => ({
      covers: ({ id, environment }) => ({ value: provided.coversExtension(id, environment) }),
      folder: () => ({ value: provided.folder() })
    })
  }
})
