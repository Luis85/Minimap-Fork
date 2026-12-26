import { workflowStores } from '@tests/fakes/workflow-profile'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { workflow } from '@src/shared/contract/workflow'
import { routeWorkflow, type WorkflowParts } from '@src/main/ipc/routes/workflow'
import type { WindowConnection as Page } from '@src/main/ports/connection'
import type { TicketCopyViews } from '@src/main/ports/ticket-copy-views'
import { absolutePath } from '@src/shared/brands'
import { boardServicesOver, servicesOf } from '@tests/fakes/agent-board'
import { fakePage } from '@tests/fakes/connection'
import { memoryFiles } from '@tests/fakes/memory-files'
import { routeHarness, type RouteHarness } from '@tests/support/route-harness'
import { windowOperations } from '@tests/support/window-operations'

// Vorschau der Worktree-Kopie eines Tickets (worktree-management/23): Welche Datei, bestimmt der Hauptprozess.
const files = memoryFiles({ '.scratch/board/issues/12-karte.md': '# 12' })
const mocks = vi.hoisted(() => ({
  copyOfTicket: vi.fn(),
  showPreview: vi.fn(),
  /** Gilt die Anfrage nach dem Suchen noch? Sonst meldete das Feld inzwischen anderes. */
  current: vi.fn(() => true)
}))
vi.mock('@src/main/workflow/worktree-board', () => ({ copyOfTicket: mocks.copyOfTicket }))

const TICKET = '.scratch/board/issues/12-karte.md'
const slot = 'p3'
const sender = Object.assign(fakePage(1), { environment: '/ost' }) as unknown as Page
const board = { state: {}, watch: {} }
let route: RouteHarness<Page>

beforeEach(() => {
  vi.clearAllMocks()
  const environment = { path: absolutePath('/ost'), name: '' }
  const registry = {
    environmentOf: (page: { environment?: string }) => (page.environment ? environment : null),
    environmentPages: () => [{ page: sender, environment }]
  }
  const stores = workflowStores()
  const services = servicesOf(boardServicesOver({ ...stores, files, board, registry } as never))
  // Den Weg vom Fenster zu seinem Feld prüft `tests/unit/main/app/ticket-copy.test.ts`; hier nimmt es jede Anfrage.
  const copies: TicketCopyViews = {
    field: (folder, field, windowId) => ({
      included: false,
      copyOf: () => undefined,
      begin: () => mocks.current,
      showAgain: () => {},
      show: (ticket, worktree) =>
        mocks.showPreview(worktree ?? folder, field, worktree && ticket, windowId === sender.id && sender)
    })
  }
  const parts = {
    ...stores,
    files,
    board,
    registry,
    operations: windowOperations(services, registry as never, undefined, copies)
  } as unknown as WorkflowParts
  route = routeHarness<Page>((router) => routeWorkflow(router, parts))
})

describe('workflow.showTicketCopy', () => {
  it('zeigt die Datei aus dem Ordner der geltenden Fassung und nennt ihn', async () => {
    mocks.copyOfTicket.mockResolvedValueOnce('/ost.worktrees/board')
    expect(await route.call(workflow.showTicketCopy, { slot, path: TICKET }, sender)).toEqual({
      kind: 'shown',
      worktree: '/ost.worktrees/board'
    })
    expect(mocks.copyOfTicket).toHaveBeenCalledWith(board.state, files, '/ost', TICKET)
    // Der Worktree ist die Wurzel des Lesens: Der Datei-Port prüft, dass die Datei darin liegt.
    expect(mocks.showPreview).toHaveBeenCalledWith('/ost.worktrees/board', slot, TICKET, sender)
  })

  it('gilt keine Kopie mehr, liest es nichts und sagt `main`; ein alter Wächter des Feldes endet', async () => {
    mocks.copyOfTicket.mockResolvedValueOnce(undefined)
    expect(await route.call(workflow.showTicketCopy, { slot, path: TICKET }, sender)).toEqual({ kind: 'main' })
    expect(mocks.showPreview).toHaveBeenCalledTimes(1)
    expect(mocks.showPreview).toHaveBeenCalledWith('/ost', slot, undefined, sender)
  })

  it('gibt es das Ticket gar nicht mehr, sagt es dem Fenster dasselbe wie ohne Kopie', async () => {
    const gone = '.scratch/board/issues/13-fort.md'
    expect(await route.call(workflow.showTicketCopy, { slot, path: gone }, sender)).toEqual({ kind: 'main' })
    expect(mocks.showPreview).toHaveBeenCalledWith('/ost', slot, undefined, sender)
  })

  it('meldet das Feld während des Suchens anderes, startet es keinen Wächter', async () => {
    mocks.copyOfTicket.mockResolvedValueOnce('/ost.worktrees/board')
    mocks.current.mockReturnValueOnce(false)
    expect(await route.call(workflow.showTicketCopy, { slot, path: TICKET }, sender)).toEqual({ kind: 'stale' })
    expect(mocks.showPreview).not.toHaveBeenCalled()
  })
})
