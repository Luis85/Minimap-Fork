/** Die Roadmap im Fenster (remote-control/570): fragt am Tor, als der Mensch an diesem Fenster. */
import { roadmap as contract } from '../../../shared/contract/roadmap'
import type { AppRouter } from '../sender'
import { askGate, type AgentOperationParts } from './agent-operations'

export const routeRoadmap = (router: AppRouter, operations: AgentOperationParts) =>
  router.area(contract, { read: askGate(operations, contract.read) })
