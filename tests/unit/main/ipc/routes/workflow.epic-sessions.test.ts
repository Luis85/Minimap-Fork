import { describe, expect, it } from 'vitest'
import { workflow } from '@src/shared/contract/workflow'
import { routeWorkflow, type WorkflowParts } from '@src/main/ipc/routes/workflow'
import { jsonCosts } from '@src/main/adapters/app-data/cost-profile'
import { APP_FILES } from '@src/main/ports/app-data'
import type { WindowConnection as Page } from '@src/main/ports/connection'
import { boardParts, boardServicesOver, servicesOf } from '@tests/fakes/agent-board'
import { memoryAppData } from '@tests/fakes/app-data'
import { fakePage } from '@tests/fakes/connection'
import { memoryFiles } from '@tests/fakes/memory-files'
import { routeHarness } from '@tests/support/route-harness'
import { windowOperations } from '@tests/support/window-operations'
import { sid } from '@tests/fakes/session-id'

// „Neue Session in diesem Epic“ (kosten/13): Die Verknüpfung landet nur in den App-Daten, je Umgebung des Fensters.
const windowIn = (environment: string) => ({ ...fakePage(1), environment }) as unknown as Page

function routes() {
  const { appData, files } = memoryAppData()
  const registry = {
    environmentPages: () => [],
    environmentOf: (page: { environment?: string }) => (page.environment ? { path: page.environment, name: '' } : null)
  }
  // Geschrieben wird im Dienst, nicht in der Route (workflow-board/80).
  const board = { ...boardParts(memoryFiles({})), costProfile: jsonCosts(appData, 'posix') }
  const operations = windowOperations(servicesOf(boardServicesOver(board)), registry as never)
  const parts = { ...board, registry, operations } as unknown as WorkflowParts
  return { route: routeHarness<Page>((router) => routeWorkflow(router, parts)), files }
}

describe('workflow.linkEpicSession', () => {
  it('merkt die Session unter der Umgebung des Fensters und dem Epic', async () => {
    const { route, files } = routes()
    const input = { epic: 'kosten', sessionId: sid('s1') }
    expect(await route.call(workflow.linkEpicSession, input, windowIn('/ost'))).toEqual({ kind: 'saved' })
    expect(await route.call(workflow.linkEpicSession, input, windowIn('/west'))).toEqual({ kind: 'saved' })
    expect(files.get(APP_FILES.epicSessions)).toEqual({ '/ost': { kosten: ['s1'] }, '/west': { kosten: ['s1'] } })
  })

  it('weist eine ungültige Epic-ID am Vertrag ab, ohne zu schreiben', async () => {
    const { route, files } = routes()
    await expect(
      route.call(workflow.linkEpicSession, { epic: 'Kein Epic', sessionId: sid('s1') }, windowIn('/ost'))
    ).rejects.toThrow()
    expect(files.has(APP_FILES.epicSessions)).toBe(false)
  })
})
