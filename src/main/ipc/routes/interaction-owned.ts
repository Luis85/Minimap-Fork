/**
 * Die Frage eines Fensters (agent-driven-interactions/10, 21): Sie zählt nur, wenn ihre Umgebung die des Fensters
 * oder einer ihrer Worktrees ist; sonst `undefined`, und die Route antwortet `unauthorized`, ohne zu verraten, ob es
 * sie gibt.
 */
import type { Interaction } from '../../../shared/interactions/interaction'
import { pathPlatformFor, sameFolder } from '../../../shared/path-containment'
import type { WindowConnection } from '../../ports/connection'
import type { WindowRegistry } from '../../ports/window-registry'

export interface OwnedParts {
  registry: Pick<WindowRegistry, 'environmentOf'>
  /** Die gespeicherte Frage zur ID. */
  interactionOf(id: string): Interaction | undefined
  worktrees?: { rootsOf(environmentPath: string): readonly string[] }
  platform: { id: string }
}

export function ownedInteractions(parts: OwnedParts) {
  const pathPlatform = pathPlatformFor(parts.platform.id)
  return (sender: WindowConnection, id: string): Interaction | undefined => {
    const environment = parts.registry.environmentOf(sender)?.path
    const interaction = parts.interactionOf(id)
    if (!environment || !interaction) return undefined
    const roots = [environment, ...(parts.worktrees?.rootsOf(environment) ?? [])]
    const here = roots.some((root) => sameFolder(root, interaction.owner.environmentId, pathPlatform))
    return here ? interaction : undefined
  }
}

export interface OwnedListParts extends Omit<OwnedParts, 'interactionOf'> {
  /** Alle gespeicherten Interaktionen. */
  interactions(): readonly Interaction[]
}

/** Die IDs der Fragen in der Umgebung des Fensters mit ihren Worktrees (Ticket 23); ohne Umgebung keine. */
export function ownedIds(parts: OwnedListParts) {
  const pathPlatform = pathPlatformFor(parts.platform.id)
  return (sender: WindowConnection): string[] => {
    const environment = parts.registry.environmentOf(sender)?.path
    if (!environment) return []
    const roots = [environment, ...(parts.worktrees?.rootsOf(environment) ?? [])]
    return parts
      .interactions()
      .filter((interaction) => roots.some((root) => sameFolder(root, interaction.owner.environmentId, pathPlatform)))
      .map((interaction) => interaction.id)
  }
}
