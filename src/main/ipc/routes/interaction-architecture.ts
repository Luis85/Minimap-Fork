/**
 * Anfragen zur Architekturprüfung im App-Rahmen (agent-driven-interactions/52): Belege und Hinweise, Vorschau und
 * Bestätigung des Auftrags. Es zählt nur die Umgebung des Fensters mit ihren Worktrees; eine Frage einer anderen
 * Umgebung ist `unauthorized`, ohne zu verraten, ob es sie gibt.
 */
import { interactionArchitecture } from '../../../shared/contract/interaction-architecture'
import { refuse } from '../../../shared/interactions/reasons'
import type { ArchitectureOrder } from '../../interaction-frame'
import type { Disposable } from '../../ports/disposable'
import type { AppRouter } from '../sender'
import { ownedInteractions, type OwnedParts } from './interaction-owned'

interface ArchitectureRouteParts extends OwnedParts {
  order: ArchitectureOrder
}

export function routeInteractionArchitecture(router: AppRouter, parts: ArchitectureRouteParts): Disposable {
  const { order } = parts
  const owned = ownedInteractions(parts)
  return router.area(interactionArchitecture, {
    review: ({ interactionId }, sender) => {
      const interaction = owned(sender, interactionId)
      return interaction ? order.review(interaction) : refuse('unauthorized')
    },
    orderPreview: ({ interactionId, ...input }, sender) => {
      const interaction = owned(sender, interactionId)
      return interaction ? order.preview(interaction, input) : refuse('unauthorized')
    },
    order: ({ interactionId, ...input }, sender) => {
      const interaction = owned(sender, interactionId)
      return interaction ? order.confirm(interaction, input) : refuse('unauthorized')
    }
  })
}
