/**
 * Die Dienste je Umgebung im Zusammenbau (agenten-zugriff/54). Ein neuer Dienst braucht hier seine Definition und in
 * `KernelServices` seinen Namen; Tor, Tür und Fensterrouten bekommen den ganzen Auflöser, dort ändert sich nichts.
 */
import { createEnvironmentServices } from '../environment'
import type { KernelServices, ServiceDefinitions } from '../ports/environment-services'
import {
  createAgentBoard,
  createQuickAcceptances,
  createRequirementsImports,
  createTicketImages,
  type EnvironmentRuns
} from '../workflow'

interface ServiceSources {
  board: Parameters<typeof createAgentBoard>[0]
  requirementsImport: Parameters<typeof createRequirementsImports>[0]
  /** Entsteht erst mit den Routen, darum erst beim Anlegen gefragt. */
  workflowRuns: EnvironmentRuns['create']
}

/** Je Name, wie der Dienst entsteht. */
function kernelServices({
  board,
  requirementsImport,
  workflowRuns
}: ServiceSources): ServiceDefinitions<KernelServices> {
  return {
    // Hält selbst nichts: Gedächtnis und Warteschlange der Nummern gehören dem Board.
    board: { create: () => ({ for: createAgentBoard(board) }) },
    // Hält auch nichts: Jeder Aufruf liest das Bild neu.
    images: { create: (environment) => ({ for: createTicketImages(board, environment) }) },
    // Hält die gelesenen Quellen, bis ihr Import fertig ist.
    requirementsImport: { create: createRequirementsImports(requirementsImport) },
    // Hält je Abnahme den Text des Tickets davor, bis ihre Frist um ist.
    quickAcceptance: { create: createQuickAcceptances(board) },
    // Hält den Laufmonitor: Er tickt, solange die Umgebung offen ist, auch wenn niemand fragt.
    workflowRuns: { fromOpening: true, create: workflowRuns }
  }
}

type ResolverParts = Omit<Parameters<typeof createEnvironmentServices<KernelServices>>[0], 'services'>

export const composeEnvironmentServices = (sources: ServiceSources, parts: ResolverParts) =>
  createEnvironmentServices({ ...parts, services: kernelServices(sources) })
