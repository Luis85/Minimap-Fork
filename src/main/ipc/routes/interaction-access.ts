/**
 * Anfragen zur Aktivierung und zu den Dateikopien der Interaktionsseiten (agent-driven-interactions/10): Stand
 * und Wahl gelten immer für die Umgebung des Fensters, nie für einen Pfad aus der Oberfläche. Eine Frage zählt
 * wie im App-Rahmen nur, wenn ihre Umgebung die des Fensters oder einer ihrer Worktrees ist; sonst
 * `unauthorized`, ohne zu verraten, ob es sie gibt. Die Meldung `interaction-access.changed` sendet der
 * Haupt-Teil der Erweiterung (`ipc/plugins/interactions/index.ts`).
 */
import { interactionAccess } from '../../../shared/contract/interaction-access'
import type { Interaction } from '../../../shared/interactions/interaction'
import { refuse } from '../../../shared/interactions/reasons'
import { pathPlatformFor, sameFolder } from '../../../shared/path-containment'
import type { FileGrants, NetworkGrants } from '../../interaction-frame'
import type { InteractionAccess } from '../../interaction-mcp'
import type { WindowConnection } from '../../ports/connection'
import type { Disposable } from '../../ports/disposable'
import type { WindowRegistry } from '../../ports/window-registry'
import type { AppRouter } from '../sender'

const noEnvironment = { reason: 'no-environment' } as const

interface AccessRouteParts {
  access: InteractionAccess
  registry: Pick<WindowRegistry, 'environmentOf'>
  /** Die Freigaben der Dateikopien; ohne (Build ohne Kopien) ist jede Frage `unavailable`. */
  fileGrants?: FileGrants | undefined
  /** Die Freigaben der Netzaufrufe (Ticket 35); ohne (kein Transport) ist jede Frage `unavailable`. */
  networkGrants?: NetworkGrants | undefined
  /** Die gespeicherte Frage zur ID. */
  interactionOf(id: string): Interaction | undefined
  worktrees?: { rootsOf(environmentPath: string): readonly string[] }
  platform: { id: string }
}

export function routeInteractionAccess(router: AppRouter, parts: AccessRouteParts): Disposable {
  const { access, registry, fileGrants, networkGrants } = parts
  const pathPlatform = pathPlatformFor(parts.platform.id)
  /** Die Frage, wenn sie zur Umgebung des Fensters gehört. */
  function owned(sender: WindowConnection, id: string): Interaction | undefined {
    const environment = registry.environmentOf(sender)?.path
    const interaction = parts.interactionOf(id)
    if (!environment || !interaction) return undefined
    const roots = [environment, ...(parts.worktrees?.rootsOf(environment) ?? [])]
    const here = roots.some((root) => sameFolder(root, interaction.owner.environmentId, pathPlatform))
    return here ? interaction : undefined
  }
  return router.area(interactionAccess, {
    state: (_input, sender) => {
      const environment = registry.environmentOf(sender)?.path
      return environment ? access.state(environment) : noEnvironment
    },
    choose: ({ choice }, sender) => {
      const environment = registry.environmentOf(sender)?.path
      return environment ? access.choose(environment, choice) : noEnvironment
    },
    files: ({ interactionId }, sender) => {
      const interaction = owned(sender, interactionId)
      if (!interaction) return refuse('unauthorized')
      return fileGrants ? fileGrants.items(interaction) : refuse('unavailable')
    },
    decideFile: ({ interactionId, version, fileId, choice }, sender) => {
      const interaction = owned(sender, interactionId)
      if (!interaction) return refuse('unauthorized')
      return fileGrants ? fileGrants.decide(interaction, version, fileId, choice) : refuse('unavailable')
    },
    network: ({ interactionId }, sender) => {
      const interaction = owned(sender, interactionId)
      if (!interaction) return refuse('unauthorized')
      return networkGrants ? networkGrants.items(interaction) : refuse('unavailable')
    },
    decideNetwork: ({ interactionId, version, requestId, choice }, sender) => {
      const interaction = owned(sender, interactionId)
      if (!interaction) return refuse('unauthorized')
      return networkGrants ? networkGrants.decide(interaction, version, requestId, choice) : refuse('unavailable')
    }
  })
}
