/**
 * Anfragen der Ansicht „Kosten“ (kosten/06, 07, 08, 09): Die Route reicht nur durch, an
 * `createCostRequests` in `src/main/costs/cost-requests.ts` (Abo und Stand je Fenster, Preise,
 * „Für das Team speichern“, „CSV exportieren“ über den Speichern-Dialog des Systems).
 */
import { costs } from '../../../shared/contract/costs'
import { createCostRequests, type CostRequestParts } from '../../costs'
import type { Disposable } from '../../ports/disposable'
import type { AppRouter } from '../sender'
import { environmentPathIn } from './window'

export function routeCosts(router: AppRouter, parts: CostRequestParts): Disposable {
  const requests = createCostRequests(parts)
  const environmentOf = environmentPathIn(parts.registry)
  const routes = router.area(costs, {
    watch: (_input, sender) => requests.watch(sender),
    unwatch: (_input, sender) => requests.unwatch(sender),
    snapshot: (_input, sender) => requests.snapshot(environmentOf(sender)),
    prices: () => requests.prices(),
    setPrices: (edit) => requests.setPrices(edit),
    saveTeamSnapshot: (_input, sender) => requests.saveTeamSnapshot(sender),
    exportCsv: (input, sender) => requests.exportCsv(sender, input)
  })
  return {
    dispose() {
      routes.dispose()
      requests.dispose()
    }
  }
}
