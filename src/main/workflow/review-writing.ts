/**
 * Der Dienst hinter dem Port „Zur Prüfung eines Tickets schreiben“ (`ports/review-writing.ts`, workflow-board/82), je
 * Umgebung. Er schreibt mit denselben Schreibern wie bisher das Fenster und hält selbst nur die Worktrees.
 *
 * Alles zu einem Ticket geht durch die Warteschlange der Prüfung (`reviewQueue`), Notizen unter dem Ordner, unter dem sie
 * liegen (`notesRootOf`). Ein neuer Bug wartet mit den anderen neuen Tickets.
 */
import { join } from 'node:path'
import { isOwner } from '../../shared/agent-api/caller'
import type { AbsolutePath } from '../../shared/brands'
import { listedTicket } from '../../shared/workflow/board-folders'
import type { Ticket } from '../../shared/workflow/model'
import type { ReviewNoteChange } from '../../shared/workflow/review-notes'
import { agentView } from '../ports/data-folder'
import type { ServiceViewer } from '../ports/environment-services'
import type { ReviewWriting } from '../ports/review-writing'
import { boardWriteOf, lookedFolder, type BoardTicketsParts } from './board-tickets'
import { ticketRefusal } from './closed-ticket'
import { workflowConfigOf } from './follow'
import { createPointEvidence } from './point-evidence'
import { reportReviewBug } from './review-bug'
import { createReviewNotes } from './review-notes'
import type { ReviewReadingParts } from './review-reading'
import { reviewQueue } from './review-queue'
import { notesRootOf } from './review-threads'
import { runbookFor } from './runbook'
import { workBegun } from './work-begun'

/** Was zum Lesen der Prüfung nötig ist, dazu der Weg zum Board, auf dem ein Bug entsteht. */
export type ReviewWritingParts = ReviewReadingParts & BoardTicketsParts

const outside = { reason: 'outside-scope' } as const

/** Beanstandet diese Änderung etwas? Dann steht es im Prüfverlauf. */
const objects = (change: ReviewNoteChange) =>
  (change.kind === 'create' && change.note.kind === 'objection') ||
  (change.kind === 'publish' && change.as === 'objection')

/** Ergibt den Dienst je Umgebung und Aufrufer. */
export const createReviewWriting =
  (parts: ReviewWritingParts, environment: AbsolutePath) =>
  (viewer: ServiceViewer): ReviewWriting => {
    const { board, reviewProfile } = parts
    const { state } = board
    const files = agentView(parts.files, viewer)
    const own = { ...parts, files }
    const notes = createReviewNotes(reviewProfile)
    const queued = reviewQueue(parts)
    /** Wer Notizen schreibt: Nur der Nutzer am Fenster ist der Mensch. */
    const author = isOwner(viewer) ? 'human' : 'agent'

    /** Schreibt für ein Ticket, das der Aufrufer sehen darf, im Ordner, wie ihn das offene Fenster nennt. */
    async function write<Result>(ticket: string, run: (folder: AbsolutePath) => Promise<Result>) {
      const folder = await lookedFolder(parts, environment)
      const refused = await ticketRefusal(viewer, state, parts.files, folder, ticket)
      if (refused) return refused
      return run(folder)
    }
    /** Dasselbe, wenn es in der Warteschlange der Prüfung dieses Tickets an der Reihe ist. */
    const inTurn = <Result>(ticket: string, run: (folder: AbsolutePath) => Promise<Result>) =>
      write(ticket, (folder) => queued(folder, ticket, () => run(folder)))
    const rootOf = async (folder: AbsolutePath) => (await workflowConfigOf(own, folder)).root

    return {
      reportBug: (request) =>
        write(request.path, async (folder) => {
          const result = await reportReviewBug(await boardWriteOf(own, folder), reviewProfile, request)
          if ('path' in result) board.watch.refresh(folder)
          return result
        }),
      changeEvidence: (change) =>
        inTurn(change.path, async (folder) =>
          createPointEvidence(reviewProfile, files, state, folder, await rootOf(folder)).change(change)
        ),
      chooseExtra: (scope, choice) =>
        inTurn(scope.ticket, async (folder) => {
          if (listedTicket(await rootOf(folder), scope.ticket) !== scope.ticket) return { reason: 'invalid' }
          // Wie beim Lesen zählt auch ihr Ort im Hauptordner.
          const rule = isOwner(viewer) ? undefined : parts.files.dataFolder
          if (await rule?.closed(join(scope.worktree, choice.path), viewer)) return outside
          if (await rule?.closedInRepository(folder, choice.path, viewer)) return outside
          if (!reviewProfile.extras.choose(folder, scope, choice)) return { reason: 'failed' }
          if (choice.decision === 'object') state.reviewHistory?.record(folder, scope.ticket, 'objection')
          return 'saved'
        }),
      saveRunbook: (ticket, version, steps) =>
        inTurn(ticket, async (folder) =>
          (await runbookFor(files, state, folder, await rootOf(folder), ticket)).save(version, steps)
        ),
      changeNotes: (ticket, change, { signal }) =>
        write(ticket, async (folder) => {
          const reader = { environment: folder, stillAsked: () => !signal.aborted }
          const root = await notesRootOf(reader, parts.reviewSources()?.reviewThreads?.())
          if (!root) return { reason: 'unavailable' }
          const result = await queued(root, ticket, async () =>
            signal.aborted ? ({ reason: 'unavailable' } as const) : notes.change(root, ticket, change, author)
          )
          if (!('reason' in result) && objects(change)) state.reviewHistory?.record(folder, ticket, 'objection')
          return result
        }),
      beginAssignment: (ticket, revision) =>
        inTurn(ticket, async (folder) => {
          const { assignments } = state
          if (!assignments) return { reason: 'failed' }
          const config = await workflowConfigOf(own, folder)
          // Hat die Arbeit schon begonnen, sagt nur der Mensch, was beauftragt war (E318).
          const begun = isOwner(viewer)
            ? undefined
            : (found: Ticket) => workBegun(parts.reviewSources()?.returnSources, state, folder, found)
          const begin = await assignments.begin(state, folder, config, ticket, revision, begun)
          if (begin) {
            if (assignments.read(folder, ticket) !== null) return { recorded: true }
            return { recorded: false, because: begin === 'not-needed' ? 'not-needed' : 'work-began' }
          }
          const { current } = await assignments.view(state, folder, config, ticket)
          if (!current) return { reason: 'not-found' }
          return { reason: current.hash === revision ? 'failed' : 'changed' }
        })
    }
  }
