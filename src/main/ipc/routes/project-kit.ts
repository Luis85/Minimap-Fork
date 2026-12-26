/**
 * Das Projekt-Kit im Fenster (geteilte-domaene/11): Zustand, Diff, Schreiben und Entfernen fragt jeder Eintrag am Tor,
 * als der Mensch an diesem Fenster. Einen anderen Weg zum Dienst gibt es nicht.
 */
import { projectKit as contract } from '../../../shared/contract/project-kit'
import type { AppRouter } from '../sender'
import { askGate, type AgentOperationParts } from './agent-operations'

export const routeProjectKit = (router: AppRouter, operations: AgentOperationParts) =>
  router.area(contract, {
    status: askGate(operations, contract.status),
    preview: askGate(operations, contract.preview),
    write: askGate(operations, contract.write),
    remove: askGate(operations, contract.remove)
  })
