/**
 * Anfragen des App-Rahmens der Interaktionsseiten (agent-driven-interactions/04).
 * Es zählt nur die Umgebung des Fensters mit ihren Worktrees (eine Frage gehört
 * zum Arbeitsordner ihres Laufs): Eine Frage einer anderen Umgebung ist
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
  /** Die Worktrees einer Umgebung; ohne zählt nur ihr Ordner. */
  worktrees?: { rootsOf(environmentPath: string): readonly string[] }
}

export function routeInteractions(
  router: AppRouter,
  { frame, registry, worktrees }: InteractionRouteParts
): Disposable {
  /** Die Fragen der Umgebung des Fensters und ihrer Worktrees. */
  const itemsOf = (sender: Page) => {
    const environment = registry.environmentOf(sender)?.path
    if (!environment) return []
    return [environment, ...(worktrees?.rootsOf(environment) ?? [])].flatMap((root) => frame.items(root))
  }
  /** Gehört die Frage zur Umgebung des Fensters? */
  const mine = (sender: Page, id: string): boolean => itemsOf(sender).some((item) => item.interactionId === id)

  return router.area(interactions, {
    items: (_input, sender) => itemsOf(sender),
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
