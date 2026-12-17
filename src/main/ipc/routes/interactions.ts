/**
 * Anfragen des App-Rahmens der Interaktionsseiten (agent-driven-interactions/04).
 * Es zählt nur die Umgebung des Fensters: Eine Frage einer anderen Umgebung ist
 * für dieses Fenster `unauthorized`, ohne zu verraten, ob es sie gibt. Die
 * Meldung `interactions.changed` meldet der Zusammenbau an (`app/interactions-parts.ts`).
 */
import { interactions } from '../../../shared/contract/interactions'
import { refuse } from '../../../shared/interactions/reasons'
import type { InteractionFrame } from '../../interaction-frame'
import type { Disposable } from '../../ports/disposable'
import type { Page } from '../../ports/page'
import type { WindowRegistry } from '../../ports/window-registry'
import type { AppRouter } from '../sender'

interface InteractionRouteParts {
  frame: InteractionFrame
  registry: Pick<WindowRegistry, 'environmentOf'>
}

export function routeInteractions(router: AppRouter, { frame, registry }: InteractionRouteParts): Disposable {
  const environmentOf = (sender: Page): string | undefined => registry.environmentOf(sender)?.path
  /** Gehört die Frage zur Umgebung des Fensters? */
  const mine = (sender: Page, id: string): boolean => {
    const environment = environmentOf(sender)
    return environment !== undefined && frame.items(environment).some((item) => item.interactionId === id)
  }

  return router.area(interactions, {
    items: (_input, sender) => {
      const environment = environmentOf(sender)
      return environment ? frame.items(environment) : []
    },
    open: ({ interactionId }, sender) =>
      mine(sender, interactionId) ? frame.open(sender, interactionId) : refuse('unauthorized'),
    reportBounds: (input, sender) => {
      const { interactionId, ...geometry } = input
      frame.place(sender, interactionId, geometry)
    },
    close: ({ interactionId }, sender) => void frame.close(sender, interactionId),
    send: ({ interactionId, ...action }, sender) =>
      mine(sender, interactionId) ? frame.send(sender, interactionId, action) : refuse('unauthorized')
  })
}
