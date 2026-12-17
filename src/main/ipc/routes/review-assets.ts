import type { ReviewAdoption } from '../../../shared/contract/workflow-review'
import type { AbsolutePath } from '../../../shared/brands'
import type { EvidenceChange } from '../../../shared/workflow/point-evidence'
import type { RunbookStep } from '../../../shared/workflow/runbook'
import type { BugRequest } from '../../../shared/workflow/review-bug'
import type { Page } from '../../ports/page'
import {
  updateTicket,
  createPointEvidence,
  runbookFor,
  reportReviewBug,
  workflowConfigOf,
  type BoardWrite
} from '../../workflow'
import type { WorkflowParts } from './workflow'
import { independentAdopted } from '../../../shared/workflow/independent-review'

/** Projektdateien der Prüfung. Die Umgebung kommt ausschließlich vom fragenden Fenster. */
export function reviewAssetRoutes(
  parts: WorkflowParts,
  environmentPathOf: (page: Page) => AbsolutePath,
  build: (parts: WorkflowParts, base: AbsolutePath) => Promise<BoardWrite>
) {
  const { files, appData } = parts
  async function book(sender: Page, path: string) {
    const environment = environmentPathOf(sender)
    const config = await workflowConfigOf(parts, environment)
    return runbookFor(files, parts.board.state, environment, config.root, path)
  }
  async function evidence(sender: Page) {
    const base = environmentPathOf(sender)
    return createPointEvidence(appData, files, parts.board.state, base, (await workflowConfigOf(parts, base)).root)
  }
  return {
    adoptReview: async ({ path, hash, revision, sessionId }: ReviewAdoption, sender: Page) => {
      const root = environmentPathOf(sender)
      const board = await build(parts, root)
      const state = await parts.automaticReview?.read(root, path)
      const report = state?.report
      if (
        state?.state !== 'complete' ||
        report?.sessionId !== sessionId ||
        report.revision !== revision ||
        report.unchecked.length ||
        parts.registry.environmentOf(sender)?.path !== root
      )
        return { kind: 'refused', reason: 'gone' } as const
      const { verdict } = report
      const result = await updateTicket(
        board,
        path,
        hash,
        { kind: 'review', action: { kind: 'recommend', verdict }, date: verdict.date, notes: [] },
        async (ticket) => !independentAdopted(ticket, verdict)
      )
      if (result.kind === 'saved') parts.board.watch.refreshWorkflow(sender)
      return result
    },
    runbook: async (path: string, sender: Page) => (await book(sender, path)).read(),
    saveRunbook: async (
      { path, version, steps }: { path: string; version: string; steps: RunbookStep[] },
      sender: Page
    ) => (await book(sender, path)).save(version, steps),
    pointEvidence: async (path: string, sender: Page) => (await evidence(sender)).read(path),
    pointAsset: async ({ path, id }: { path: string; id: string }, sender: Page) =>
      (await evidence(sender)).asset(path, id),
    changePointEvidence: async (input: EvidenceChange, sender: Page) => (await evidence(sender)).change(input),
    reportBug: async (input: BugRequest, sender: Page) => {
      const result = await reportReviewBug(await build(parts, environmentPathOf(sender)), appData, input)
      if ('path' in result) parts.board.watch.refreshWorkflow(sender)
      return result
    }
  }
}
