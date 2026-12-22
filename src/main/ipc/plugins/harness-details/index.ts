import { harnessDetailsWithContract } from '../../../../shared/plugins/harness-details/contract'
import { harnessDetails } from '../../../../shared/contract/harness-details'
import type { NativeSessions } from '../../../sessions'
import type { Settings } from '../../../settings'
import type { WindowRegistry } from '../../../ports/window-registry'
import type { CoreContext } from '../core-context'
import type { CoreFields } from '../core-fields'
import { defineMainPlugin } from '../define'
import { readTurns } from './turns'
interface HarnessCore {
  registry: Pick<WindowRegistry, 'environmentOf'>
  nativeSessions: Pick<NativeSessions, 'relations' | 'retainRunLogs'>
  settings: Pick<Settings, 'get'>
}
type Context = CoreContext<HarnessCore, Record<never, never>, typeof harnessDetailsWithContract>
export const harnessDetailsMain = defineMainPlugin(harnessDetailsWithContract, {
  // Schon der erste geöffnete Ordner aktiviert die Aufbewahrung, auch ohne Aufruf der Seite.
  contributes: { environmentOpened: () => ({ dispose: () => undefined }) },
  fields: {
    registry: { environmentOf: true },
    nativeSessions: { relations: true, retainRunLogs: true },
    settings: { get: true }
  } satisfies CoreFields<HarnessCore>,
  routes: (router, { core, own }: Context) => {
    own(core.nativeSessions.retainRunLogs(() => core.settings.get('alwaysSaveLogs')))
    return {
      harnessDetails: router.area(harnessDetails, {
        turns: async (input, sender) => {
          const root = core.registry.environmentOf(sender)?.path
          if (!root) return null
          const found = core.nativeSessions.relations(root)
          if ('reason' in found) return null
          return readTurns(found.value, input)
        }
      })
    }
  }
})
