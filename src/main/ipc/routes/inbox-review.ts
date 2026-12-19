/**
 * Rückfragen aus dem Prüfchat senden und verwerfen (erweiterungen/27): Kanäle der Inbox (`inbox.ask-review`,
 * `inbox.discard-review`), die über ihre Verknüpfungen (`reviewLinks`) in ihre Chats schreiben. Der Workflow liest
 * nur; Wurzel und Kennung kommen aus derselben Umsetzung der Fähigkeit `review-threads`, die die Inbox anbietet.
 */
import type { ChatWriteResult, NewChatInput, SendChatMessage } from '../../../shared/agent-inbox/chat-writes'
import type { ReviewQuestion } from '../../../shared/workflow/review-thread'
import { reviewLinks } from '../../agent-inbox'
import type { AppData } from '../../ports/app-data'
import type { Connection } from '../../ports/connection'
import type { WindowRegistry } from '../../ports/window-registry'
import { createReviewNotes, createSerially, reviewBinding, type ReviewThreadsMain } from '../../workflow'

type Post = (input: NewChatInput | SendChatMessage, sender: Connection) => Promise<ChatWriteResult>
const unavailable = { reason: 'unavailable' } as const

export function inboxReviewRoutes(
  registry: Pick<WindowRegistry, 'environmentOf'>,
  data: AppData | undefined,
  threads: ReviewThreadsMain,
  post?: Post
) {
  const notes = data && createReviewNotes(data)
  /** Eine Warteschlange je Zusammenbau: Senden und Verwerfen desselben Tickets laufen nacheinander. */
  const serially = createSerially()
  async function bound(sender: Connection) {
    const binding = await reviewBinding(sender, registry, threads)
    return binding === 'none' ? undefined : binding
  }
  return {
    async askReview(question: ReviewQuestion, sender: Connection) {
      const binding = await bound(sender)
      if (!binding || !notes || !data || !post) return unavailable
      const state = notes.read(binding.root, question.path)
      if ('reason' in state) return unavailable
      return reviewLinks(data, binding.id, serially).send(question, state.journal[0]?.note.id, (input) =>
        post(input, sender)
      )
    },
    async discardReview({ path, requestId }: { path: string; requestId: string }, sender: Connection) {
      const binding = await bound(sender)
      if (!binding || !data) return unavailable
      return reviewLinks(data, binding.id, serially).discard(path, requestId)
    }
  }
}
