/**
 * Für die Routentests der Prüfung (workflow-board/79, 82): dieselben Teile mit dem Tor, an dem das Fenster liest und
 * schreibt, und der Warteschlange des Boards. Was ein Test den Teilen später gibt, etwa die Gespräche, sieht auch der
 * Dienst. `open`: die offenen Umgebungen; ohne sie lebt ein Dienst nur für den laufenden Aufruf. `scopeOf`: die Bereiche der Fenster, wenn der Test
 * eines schließt.
 */
import type { WorkflowParts } from '@src/main/ipc/routes/workflow'
import type { ScopeOf } from '@src/main/page/connection-scope'
import type { AbsolutePath } from '@src/shared/brands'
import {
  createBoardDecisions,
  createBoardFeeds,
  createQuickAcceptances,
  createReviewReadings,
  createReviewWriting,
  type BoardDecisionsParts,
  type ReviewParts,
  type ReviewWritingParts
} from '@src/main/workflow'
import { createSerially } from '@src/shared/util/serially'
import { boardParts, servicesOf } from '../fakes/agent-board'
import { memoryFiles } from '../fakes/memory-files'
import { windowOperations } from './window-operations'

/** Dazu, woraus die Prüfung liest; in der App bekommt es der Dienst über `connectReview`. */
export type ReviewRouteParts = WorkflowParts & Omit<ReviewParts, 'board' | 'files'>

export function withReviewReading(
  given: object,
  open: () => readonly AbsolutePath[] = () => [],
  scopeOf?: ScopeOf
): ReviewRouteParts {
  const parts = given as ReviewRouteParts
  const files = parts.files ?? memoryFiles({})
  const board = {
    ...parts.board,
    state: { ...parts.board?.state, serially: createSerially() },
    watch: { ...parts.board?.watch, refresh: () => {} }
  }
  const registry = { ...parts.registry, environmentPages: parts.registry?.environmentPages ?? (() => []) }
  const whole = Object.assign(parts, { board, files, registry, pathPlatform: 'posix' as const })
  const reviewSources = () => whole
  const writing = Object.assign(whole, { reviewSources }) as unknown as ReviewWritingParts
  // Das Ticket nach der Rücknahme liest das Fenster aus dem Strom des Boards, hier über denselben Dateien.
  const shown = boardParts(files)
  const services = servicesOf(
    {
      reviewReading: { create: createReviewReadings(writing) },
      reviewWriting: { create: (environment) => ({ for: createReviewWriting(writing, environment) }) },
      boardDecisions: {
        create: (environment) => ({
          for: createBoardDecisions(writing as unknown as BoardDecisionsParts, environment)
        })
      },
      quickAcceptance: { create: createQuickAcceptances(writing) },
      boardFeed: { create: createBoardFeeds(shown) }
    },
    open
  )
  return Object.assign(whole, { services, operations: windowOperations(services, registry, scopeOf) })
}
