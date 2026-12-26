/**
 * Was ein Fenster zur Prüfung eines Tickets liest (workflow-board/79): Jeder Eintrag fragt seine Operation am Tor und
 * antwortet weiter in der Form, die die Oberfläche kennt.
 */
import { expect, it, vi } from 'vitest'
import { workflow } from '@src/shared/contract/workflow'
import { routeWorkflow } from '@src/main/ipc/routes/workflow'
import { createAssignments } from '@src/main/workflow'
import type { WindowConnection as Page } from '@src/main/ports/connection'
import { fakePage } from '@tests/fakes/connection'
import { memoryFiles } from '@tests/fakes/memory-files'
import { workflowStores } from '@tests/fakes/workflow-profile'
import { U } from '@tests/support/agent-api-example'
import { withReviewReading } from '@tests/support/review-route'
import { ASSET_ID, HEAD, LOG_ID, RETURN_ID, reviewedTicket, reviewSources } from '@tests/support/reviewed-ticket'
import { routeHarness } from '@tests/support/route-harness'

const NAME = 'Geprüft'
const reviewed = reviewedTicket('.scratch/beta/issues/07-geprueft.md', NAME)
const { path } = reviewed

function setup() {
  const files = memoryFiles(reviewed.files)
  const stores = workflowStores()
  reviewed.save(stores.reviewProfile, U)
  const assignments = createAssignments(files, stores.reviewProfile, { head: async () => ({ reason: 'failed' }) })
  const parts = withReviewReading({
    ...{ files, ...stores, ...reviewSources() },
    registry: { environmentOf: () => ({ path: U, name: 'u' }) },
    board: { state: { assignments }, watch: { refreshWorkflow: vi.fn() } }
  })
  const answer = vi.spyOn(parts.operations.gate, 'answer')
  const route = routeHarness<Page>((router) => routeWorkflow(router, parts))
  return { answer, call: route.call, page: fakePage(1) }
}

it('jeder Eintrag fragt seine Operation und behält seine Form', async () => {
  const { answer, call, page } = setup()
  expect(await call(workflow.pointEvidence, path, page)).toMatchObject({ entries: [{ text: NAME }] })
  expect(await call(workflow.pointAsset, { path, id: ASSET_ID }, page)).toEqual({ data: reviewed.image })
  expect(await call(workflow.pointAsset, { path, id: LOG_ID }, page)).toEqual({ data: new Uint8Array(reviewed.log) })
  expect(await call(workflow.extraChoices, reviewed.scope, page)).toMatchObject([{ path: `${NAME}.ts` }])
  expect(await call(workflow.returnHistory, path, page)).toMatchObject({ entries: [{ id: RETURN_ID }] })
  expect(await call(workflow.recheckFiles, { path, id: RETURN_ID, head: HEAD }, page)).toEqual(['b.ts'])
  expect(await call(workflow.independentReview, path, page)).toMatchObject({ state: 'running' })
  expect(await call(workflow.runbook, path, page)).toMatchObject({ steps: [{ name: NAME }] })
  expect(await call(workflow.reviewNotes, path, page)).toMatchObject({ notes: [{ text: NAME }] })
  expect(await call(workflow.reviewDesign, path, page)).toMatchObject({ path: reviewed.design })
  expect(await call(workflow.assignment, path, page)).toMatchObject({ original: { title: NAME } })
  expect(answer.mock.calls.map(([{ operation }]) => operation)).toEqual([
    ...['board.point-evidence', 'board.point-asset', 'board.point-asset', 'board.extra-choices'],
    ...['board.return-history', 'board.recheck-files', 'board.independent-review', 'board.runbook'],
    ...['board.review-notes', 'board.review-design', 'board.assignment']
  ])
})

it('ein Grund der Operation bleibt der Grund des Fensters', async () => {
  const { call, page } = setup()
  expect(await call(workflow.pointEvidence, '../fremd.md', page)).toEqual({ reason: 'invalid' })
  const gone = '4b1d5f0e-3c1a-4d52-9d3e-0a6f2f6f9fff'
  expect(await call(workflow.pointAsset, { path, id: gone }, page)).toEqual({ reason: 'missing' })
  expect(await call(workflow.runbook, 'README.md', page)).toEqual({ reason: 'unavailable' })
  expect(await call(workflow.reviewNotes, 'README.md', page)).toEqual({ reason: 'invalid' })
  expect(await call(workflow.recheckFiles, { path, id: gone, head: HEAD }, page)).toBeNull()
})
