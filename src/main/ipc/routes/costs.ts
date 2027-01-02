/**
 * Anfragen der Ansicht „Kosten“ (kosten/06, 07, 08, 09): Die Route reicht nur durch, an
 * `CostRequests` (`src/main/costs/cost-requests.ts`, gebaut in `costRequestsOf`, `cost-requests-parts.ts`):
 * Abo und Stand je Fenster, Preise, „Für das Team speichern“, „CSV exportieren“ über den Speichern-Dialog.
 */
import { costs } from '../../../shared/contract/costs'
import type { CostRequests } from '../../costs'
import type { Disposable } from '../../ports/disposable'
import type { WindowRegistry } from '../../ports/window-registry'
import type { AppRouter } from '../sender'
import { environmentPathIn, windowStillIn } from './window'

export function routeCosts(
  router: AppRouter,
  requests: CostRequests,
  registry: Pick<WindowRegistry, 'environmentOf'>
): Disposable {
  const environmentOf = environmentPathIn(registry)
  const routes = router.area(costs, {
    watch: (_input, sender) => requests.watch(sender),
    unwatch: (_input, sender) => requests.unwatch(sender),
    snapshot: (_input, sender) => requests.snapshot(environmentOf(sender)),
    async toolDetails(_input, sender) {
      const root = environmentOf(sender)
      const data = await requests.toolDetails(root)
      if (!windowStillIn(registry, sender, root)) throw new Error('gone')
      return data
    },
    setCallRetention: ({ days }, sender) => requests.setCallRetention(environmentOf(sender), days),
    shareToolDetails: ({ shared }, sender) => requests.shareToolDetails(environmentOf(sender), shared),
    setToolDetails: ({ enabled }, sender) => requests.setToolDetails(environmentOf(sender), enabled),
    prices: () => requests.prices(),
    setPrices: (edit) => requests.setPrices(edit),
    saveTeamSnapshot: (_input, sender) => requests.saveTeamSnapshot(sender),
    machineLabel: () => requests.machineLabel(),
    renameMachine: ({ label }) => requests.renameMachine(label),
    exportTools: (input, sender) => requests.exportTools(sender, input),
    exportCsv: (input, sender) => requests.exportCsv(sender, input)
  })
  return {
    dispose() {
      routes.dispose()
      requests.dispose()
    }
  }
}
