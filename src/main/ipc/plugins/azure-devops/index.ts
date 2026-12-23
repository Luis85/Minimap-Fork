/**
 * Haupt-Teil der Kern-Erweiterung Azure DevOps (azure-devops/02): baut den Dienst der Verbindungen beim ersten Gebrauch
 * aus den Ports `azureDevOps` und `azureOrigin`. Die Bestätigungen liegen in den Daten der Erweiterung (`api.data`).
 * Eine Prüfung endet mit dem Fenster, das sie begann, und mit der Erweiterung.
 */
import type { AbsolutePath } from '../../../../shared/brands'
import { azureDevOps } from '../../../../shared/contract/azure-devops'
import { azureDevOpsWithContract } from '../../../../shared/plugins/azure-devops/contract'
import { createAzureConnections, createConfirmations, type AzureConnectionsParts } from '../../../azure-devops'
import type { ConnectionScopes } from '../../../page/connection-scope'
import type { AzureDevOps, ReadOriginUrl } from '../../../ports/azure-devops'
import type { Connection } from '../../../ports/connection'
import type { WindowRegistry } from '../../../ports/window-registry'
import type { CoreContext } from '../core-context'
import type { CoreFields } from '../core-fields'
import { defineMainPlugin } from '../define'

/** Was der Teil aus dem Zusammenbau braucht (`core`); `routeAll` prüft beim Übersetzen, dass `RouteDependencies` es hat. */
interface AzureDevOpsCore {
  ports: { azureDevOps: AzureDevOps; azureOrigin: ReadOriginUrl }
  files: AzureConnectionsParts['files']
  registry: Pick<WindowRegistry, 'environmentOf'>
  scopes: Pick<ConnectionScopes, 'scopeOf'>
}

type Context = CoreContext<AzureDevOpsCore, Record<never, never>, typeof azureDevOpsWithContract>

export const azureDevOpsMain = defineMainPlugin(azureDevOpsWithContract, {
  fields: {
    ports: { azureDevOps: true, azureOrigin: true },
    files: true,
    registry: { environmentOf: true },
    scopes: { scopeOf: true }
  } satisfies CoreFields<AzureDevOpsCore>,
  provides: ({ api, core, own }: Context) =>
    own(
      createAzureConnections({
        azure: core.ports.azureDevOps,
        readOrigin: core.ports.azureOrigin,
        files: core.files,
        confirmations: createConfirmations(api.data)
      })
    ),
  routes(router, { core }, { provided: connections }) {
    const root = (sender: Connection): AbsolutePath | undefined => core.registry.environmentOf(sender)?.path
    /** Ein Signal, das mit dem Fenster endet, solange `run` läuft. */
    async function whileOpen<T>(sender: Connection, run: (signal: AbortSignal) => Promise<T>): Promise<T> {
      const controller = new AbortController()
      const scope = core.scopes.scopeOf(sender)
      const end = scope.own({ dispose: () => controller.abort() })
      try {
        return await run(controller.signal)
      } finally {
        scope.disown(end)
      }
    }
    return {
      azureDevOps: router.area(azureDevOps, {
        state: async (_, sender) => {
          const path = root(sender)
          return path ? connections.state(path) : { kind: 'none' }
        },
        connect: async (input, sender) => {
          const path = root(sender)
          if (!path) return { reason: 'unavailable' }
          return whileOpen(sender, (signal) => connections.connect(path, input, signal))
        },
        cancel: async (_, sender) => {
          const path = root(sender)
          if (path) await connections.cancel(path)
        },
        disconnect: async (input, sender) => {
          const path = root(sender)
          return path ? connections.disconnect(path, input) : { reason: 'unavailable' }
        }
      })
    }
  }
})
