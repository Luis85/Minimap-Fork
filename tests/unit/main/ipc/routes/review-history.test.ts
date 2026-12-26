import { workflowStores } from '@tests/fakes/workflow-profile'
import { it, expect } from 'vitest'
import { absolutePath, entryPath } from '@src/shared/brands'
import { workflow } from '@src/shared/contract/workflow'
import { memoryAppData } from '@tests/fakes/app-data'
import { createBoard } from '@src/main/workflow'
import { boardServicesOver, servicesOf, type boardParts } from '@tests/fakes/agent-board'
import { fakeFileWatcher } from '@tests/fakes/file-watcher'
import { fakePage } from '@tests/fakes/connection'
import { routeHarness } from '@tests/support/route-harness'
import { windowOperations } from '@tests/support/window-operations'
import { routeWorkflow, type WorkflowParts } from '@src/main/ipc/routes/workflow'
import { createReviewHistory } from '@src/main/adapters/app-data/review-history'
import { memoryFiles } from '@tests/fakes/memory-files'
import type { WindowConnection as Page } from '@src/main/ports/connection'

it('unterscheidet Wiederöffnen und Rückgabe und zählt keinen Schreibkonflikt', async () => {
  const root = absolutePath('/test')
  const path = entryPath('.scratch/alpha/issues/02-test.md')
  const text = '---\nstage: verify\nresolved_from: ready-for-agent\n---\n# 02: Test\n\n**Status:** resolved\n'
  const files = memoryFiles({ [path]: text })
  const { appData } = memoryAppData()
  const sender = fakePage(2)
  let at = 100
  const reviewHistory = createReviewHistory(appData, () => at)
  const registry = { environmentOf: () => ({ path: root, name: 'Test' }), environmentPages: () => [] }
  const stores = workflowStores(appData)
  const board = createBoard({
    files,
    ...{ watcher: fakeFileWatcher(), log: { error: () => {} }, boardConfig: stores.boardConfig },
    reviewProfile: { ...stores.reviewProfile, history: reviewHistory }
  })
  const shared = { ...stores, files, registry, board, pathPlatform: 'posix' as const, log: { error: () => {} } }
  // Der Eintrag „wieder geöffnet“ entsteht im Dienst, nicht in der Route (workflow-board/72).
  const services = servicesOf(boardServicesOver(shared as unknown as ReturnType<typeof boardParts>))
  const parts = { operations: windowOperations(services, registry), ...shared } as unknown as WorkflowParts
  const route = routeHarness<Page>((router) => routeWorkflow(router, parts))
  expect(await route.call(workflow.setReviewHistory, true, sender)).toEqual({ enabled: true, events: [] })
  const reopened = await route.call(
    workflow.update,
    { path, hash: files.hash.sha256OfText(text), change: { kind: 'reopen' } },
    sender
  )
  if (reopened.kind !== 'saved') throw Error(reopened.kind)
  const decide = (hash: string) =>
    route.call(
      workflow.decide,
      { path, hash, notes: [], action: { kind: 'return', task: 'Vertraulicher Text', selected: [] } },
      sender
    )
  expect(await decide('veraltet')).toMatchObject({ write: { kind: 'changed' } })
  at++
  expect(await decide(reopened.ticket.hash)).toMatchObject({ write: { kind: 'saved' } })
  const history = await route.call(workflow.reviewHistory, undefined, sender)
  expect(history).toMatchObject({
    events: [
      { at: 100, kind: 'reopened' },
      { at: 101, kind: 'objection' }
    ]
  })
  expect(JSON.stringify(history)).not.toContain('Vertraulich')
})
