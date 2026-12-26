/**
 * Die Dienste je Umgebung im Zusammenbau (agenten-zugriff/54). Ein neuer Dienst braucht hier seine Definition und in
 * `KernelServices` seinen Namen; Tor, Tür und Fensterrouten bekommen den ganzen Auflöser, dort ändert sich nichts.
 */
import { createEnvironmentServices } from '../environment'
import type { KernelServices, ServiceDefinitions } from '../ports/environment-services'
import { createAgentBoard, createTicketImages } from '../workflow'

interface ServiceSources {
  board: Parameters<typeof createAgentBoard>[0]
}

/** Je Name, wie der Dienst entsteht. */
function kernelServices({ board }: ServiceSources): ServiceDefinitions<KernelServices> {
  return {
    // Hält selbst nichts: Gedächtnis und Warteschlange der Nummern gehören dem Board.
    board: { create: () => ({ for: createAgentBoard(board) }) },
    // Hält auch nichts: Jeder Aufruf liest das Bild neu.
    images: { create: (environment) => ({ for: createTicketImages(board, environment) }) }
  }
}

type ResolverParts = Omit<Parameters<typeof createEnvironmentServices<KernelServices>>[0], 'services'>

export const composeEnvironmentServices = (sources: ServiceSources, parts: ResolverParts) =>
  createEnvironmentServices({ ...parts, services: kernelServices(sources) })
