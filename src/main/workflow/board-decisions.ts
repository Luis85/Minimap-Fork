/**
 * Der Dienst hinter dem Port „Über Tickets entscheiden“ (`ports/board-decisions.ts`, workflow-board/86), je Umgebung. Er
 * entscheidet mit denselben Schreibern wie bisher das Fenster (`decideTicket`, `verifiedQuick`, `adoptReview`) in der
 * Warteschlange der Prüfung und hält selbst nur die Worktrees.
 */
import type { AbsolutePath } from '../../shared/brands'
import type { BoardDecisions } from '../ports/board-decisions'
import { agentView } from '../ports/data-folder'
import type { ServiceViewer } from '../ports/environment-services'
import type { WindowRegistry } from '../ports/window-registry'
import type { WorkflowProfile } from '../ports/workflow-profile'
import { adoptReview } from './adopt-review'
import { boardWriteOf, lookedFolder } from './board-tickets'
import { decideTicket } from './decide'
import { verifiedQuick } from './quick-check'
import { returnSources } from './return-sources'
import type { ReviewParts } from './review-parts'
import { createReviewNotes } from './review-notes'
import { reviewQueue } from './review-queue'
import { notesRootOf, type ReviewReader } from './review-threads'
import type { ReviewWritingParts } from './review-writing'

export type BoardDecisionsParts = ReviewWritingParts & {
  /** Die Läufe, deren Ergebnis für eine schnelle Abnahme zählt. */
  workflows: WorkflowProfile
  registry: Pick<WindowRegistry, 'environmentPages' | 'environmentOf'>
}

const refused = { kind: 'refused', reason: 'gone' } as const
const confirm = { reason: 'confirm' } as const

/** Ergibt den Dienst je Umgebung und Aufrufer. */
export const createBoardDecisions =
  (parts: BoardDecisionsParts, environment: AbsolutePath) =>
  (viewer: ServiceViewer): BoardDecisions => {
    const { board, registry, reviewProfile } = parts
    const files = agentView(parts.files, viewer)
    const own = { ...parts, files }
    const notes = createReviewNotes(reviewProfile)
    const queued = reviewQueue(parts)
    const page = 'window' in viewer ? viewer.window : undefined

    /** Zeigt das fragende Fenster noch diese Umgebung? Wer ohne Fenster fragt, zeigt keine andere. */
    const shown = () => page === undefined || registry.environmentOf({ id: page })?.path === environment
    const readerOf = (folder: AbsolutePath, signal: AbortSignal): ReviewReader => ({
      environment: folder,
      stillAsked: () => !signal.aborted && shown()
    })
    /** Was erst mit den Routen entsteht, wird je Frage neu gelesen. */
    const review = (): ReviewParts => ({ ...parts.reviewSources(), ...own })
    const rootOf = (reader: ReviewReader) => notesRootOf(reader, parts.reviewSources()?.reviewThreads?.())

    return {
      async decide(input, { signal }) {
        const folder = await lookedFolder(parts, environment)
        const write = await boardWriteOf(own, folder)
        const reader = readerOf(folder, signal)
        const root = await rootOf(reader)
        const sources = review()
        if (input.action.kind === 'accept' && (await sources.reviewBusy?.(folder, input.path)))
          return { write: refused, handedOff: false }
        const result = await queued(root, input.path, () =>
          decideTicket(write, root, notes, input, returnSources(sources, reader, root))
        )
        if (result.write.kind === 'saved' && input.action.kind === 'return')
          board.state.reviewHistory?.record(folder, input.path, 'objection')
        board.watch.refresh(folder)
        return result
      },
      async acceptQuickly(input, accept, { signal }) {
        const folder = await lookedFolder(parts, environment)
        const reader = readerOf(folder, signal)
        const root = await rootOf(reader)
        if (!root) return confirm
        const write = await boardWriteOf(own, folder)
        const { stillAsked } = reader
        const reply = await queued(root, input.path, () =>
          accept(input.path, input.hash, (ticket) =>
            verifiedQuick(
              { ...{ parts: review(), board: write, stillAsked }, ...{ root, ticket, input } },
              notes
            ).catch(() => false)
          )
        )
        if ('ticket' in reply) board.watch.refresh(folder)
        return reply
      },
      async adoptReview(input, { signal }) {
        const folder = await lookedFolder(parts, environment)
        const { stillAsked } = readerOf(folder, signal)
        const result = await adoptReview(await boardWriteOf(own, folder), review(), input, stillAsked)
        if (result.kind === 'saved') board.watch.refresh(folder)
        return result
      },
      setIndependentReview: (on) =>
        parts.reviewSources()?.automaticReview?.set(environment, on) ?? { reason: 'unsaved' }
    }
  }
