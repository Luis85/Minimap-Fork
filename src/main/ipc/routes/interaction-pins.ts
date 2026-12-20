/**
 * Anfragen zu angehefteten Interaktionen (agent-driven-interactions/23; Q59, Q69): Es zählt nur die Umgebung des
 * Fensters mit ihren Worktrees, wie im App-Rahmen; eine Interaktion einer anderen Umgebung ist `unauthorized`.
 * Geschrieben wird nur in die App-Daten (`InteractionPins`), danach erfahren alle Fenster davon.
 */
import { interactionPins } from '../../../shared/contract/interaction-pins'
import type { Interaction } from '../../../shared/interactions/interaction'
import { refuse } from '../../../shared/interactions/reasons'
import { pathPlatformFor, sameFolder } from '../../../shared/path-containment'
import type { InteractionPins } from '../../interaction-frame'
import type { WindowConnection } from '../../ports/connection'
import type { Disposable } from '../../ports/disposable'
import type { WindowRegistry } from '../../ports/window-registry'
import type { AppRouter } from '../sender'

interface PinRouteParts {
  pins: InteractionPins
  registry: Pick<WindowRegistry, 'environmentOf'>
  /** Alle gespeicherten Interaktionen. */
  interactions(): readonly Interaction[]
  worktrees?: { rootsOf(environmentPath: string): readonly string[] }
  platform: { id: string }
  /** Eine Interaktion wurde angeheftet oder gelöst. */
  changed(): void
}

export function routeInteractionPins(router: AppRouter, parts: PinRouteParts): Disposable {
  const { pins, registry } = parts
  const pathPlatform = pathPlatformFor(parts.platform.id)
  /** Die Interaktionen der Umgebung des Fensters. */
  function ownIds(sender: WindowConnection): string[] {
    const environment = registry.environmentOf(sender)?.path
    if (!environment) return []
    const roots = [environment, ...(parts.worktrees?.rootsOf(environment) ?? [])]
    const here = (interaction: Interaction) =>
      roots.some((root) => sameFolder(root, interaction.owner.environmentId, pathPlatform))
    return parts
      .interactions()
      .filter(here)
      .map((interaction) => interaction.id)
  }
  return router.area(interactionPins, {
    list: (_input, sender) =>
      Object.entries(pins.list(ownIds(sender))).map(([interactionId, kind]) => ({ interactionId, kind })),
    set: ({ interactionId, kind }, sender) => {
      if (!ownIds(sender).includes(interactionId)) return refuse('unauthorized')
      const next = pins.set(interactionId, kind)
      if ('reason' in next) return next
      parts.changed()
      return { interactionId, ...next }
    }
  })
}
