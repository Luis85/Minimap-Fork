import { projectReviewThread, type ReviewThreadQuery } from '../../../shared/agent-inbox/review-thread'
import type { InboxCoordinator } from '../../agent-inbox'
import type { AppData } from '../../ports/app-data'
import type { Page } from '../../ports/page'
import type { WindowRegistry } from '../../ports/window-registry'
import { createReviewNotes } from '../../workflow'

type Registry = Pick<WindowRegistry, 'environmentOf'>
type Coordinator = Pick<InboxCoordinator, 'reviewRoot'>
const unavailable = { reason: 'unavailable' } as const

export async function reviewBinding(sender: Page, registry: Registry, coordinator: Coordinator) {
  const context = registry.environmentOf(sender)?.path
  if (!context) return
  try {
    const resolved = await coordinator.reviewRoot(context)
    if (sender.isDestroyed() || registry.environmentOf(sender)?.path !== context) return
    if ('value' in resolved) return resolved.value
  } catch {
    // Ein nicht auflösbarer Verweis darf nie zu einer anderen Umgebung führen.
    return
  }
}

export function reviewInboxRoutes(registry: Registry, data?: AppData, coordinator?: Coordinator) {
  const notes = data && createReviewNotes(data)
  return {
    async reviewThreads(_input: unknown, sender: Page) {
      const binding = coordinator && (await reviewBinding(sender, registry, coordinator))
      if (!binding || !notes) return unavailable
      const result = notes.journals(binding.root)
      if ('reason' in result) return unavailable
      const threads = result.entries.flatMap(
        ({ path, journal }) => projectReviewThread(binding.id, path, journal) ?? []
      )
      return { threads }
    },
    async reviewThread({ path, reference }: ReviewThreadQuery, sender: Page) {
      const binding = coordinator && (await reviewBinding(sender, registry, coordinator))
      if (!binding || !notes) return unavailable
      if (reference && (reference.environment !== binding.id || reference.ticket !== path)) return unavailable
      const state = notes.read(binding.root, path)
      if ('reason' in state) return unavailable
      const thread = projectReviewThread(binding.id, path, state.journal)
      if (reference && reference.threadId !== thread?.reference.threadId) return unavailable
      return thread ? { thread } : { reason: 'missing' as const }
    }
  }
}
