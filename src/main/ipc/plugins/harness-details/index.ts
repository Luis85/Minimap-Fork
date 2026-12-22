import { harnessDetailsWithContract } from '../../../../shared/plugins/harness-details/contract'
import { harnessDetails } from '../../../../shared/contract/harness-details'
import type { NativeSessions } from '../../../sessions'
import type { WindowRegistry } from '../../../ports/window-registry'
import type { CoreContext } from '../core-context'
import type { CoreFields } from '../core-fields'
import { defineMainPlugin } from '../define'
import { readTurns } from './turns'
interface HarnessCore {
  registry: Pick<WindowRegistry, 'environmentOf'>
  nativeSessions: Pick<NativeSessions, 'relations'>
}
type Context = CoreContext<HarnessCore, Record<never, never>, typeof harnessDetailsWithContract>
export const harnessDetailsMain = defineMainPlugin(harnessDetailsWithContract, {
  fields: { registry: { environmentOf: true }, nativeSessions: { relations: true } } satisfies CoreFields<HarnessCore>,
  routes: (router, { core }: Context) => ({
    harnessDetails: router.area(harnessDetails, {
      turns: async (input, sender) => {
        const root = core.registry.environmentOf(sender)?.path
        if (!root) return null
        const found = core.nativeSessions.relations(root)
        if ('reason' in found) return null
        return readTurns(found.value, input)
      }
    })
  })
})
