/** Das Journal der Erteilungen im Fenster (agenten-zugriff/45): fragt das Tor der Agenten-API als der Mensch am Fenster. */
import { grantJournal as contract } from '../../../shared/contract/grant-journal'
import type { Disposable } from '../../ports/disposable'
import type { AppRouter } from '../sender'
import { askGate, type AgentOperationParts } from './agent-operations'

export function routeGrantJournal(router: AppRouter, operations: AgentOperationParts): Disposable {
  return router.area(contract, { page: askGate(operations, contract.page) })
}
