/** Die Routen der Läufe geben allen Umgebungen dieselbe Fastlane (workflows/88): Sie gilt auf dem ganzen Rechner. */
import { afterEach, expect, it, vi } from 'vitest'
import { jsonBoardConfig } from '@src/main/adapters/app-data/board-config'
import { jsonWorkflows } from '@src/main/adapters/app-data/workflow-profile'
import { routeWorkflowRuns } from '@src/main/ipc/routes/workflow-runs'
import type { Disposable } from '@src/main/ports/disposable'
import type { WindowConnection } from '@src/main/ports/connection'
import type * as Workflows from '@src/main/workflows'
import { absolutePath } from '@src/shared/brands'
import { workflowRuns } from '@src/shared/contract/workflow-runs'
import { memoryAppData } from '@tests/fakes/app-data'
import { fakePage } from '@tests/fakes/connection'
import { memoryFiles } from '@tests/fakes/memory-files'
import { freeTickets } from '@tests/fakes/ticket-claims'
import { routeHarness } from '@tests/support/route-harness'

const seen = vi.hoisted(() => ({ created: 0, places: [] as { environment: string; open: () => boolean }[] }))
vi.mock('@src/main/workflows', async (original) => {
  const real = await original<typeof Workflows>()
  const createFastlane: typeof real.createFastlane = (...input) => {
    seen.created++
    const fastlane = real.createFastlane(...input)
    return {
      ...fastlane,
      seat(place) {
        seen.places.push({ environment: place.environment, open: () => !!place.page() })
        return fastlane.seat(place)
      }
    }
  }
  return { ...real, createFastlane }
})

let bound: Disposable | undefined
afterEach(() => bound?.dispose())

/** Zwei offene Umgebungen an den echten Routen der Läufe. */
async function opened(more: object = {}) {
  Object.assign(seen, { created: 0, places: [] })
  const pages = ['eins', 'zwei'].map((name, index) => ({
    environment: { name, path: absolutePath('/' + name) },
    page: fakePage(index + 1)
  }))
  const registry = {
    environmentOf: ({ id }: WindowConnection) => pages.find(({ page }) => page.id === id)?.environment ?? null,
    environmentPages: () => pages
  }
  const { appData } = memoryAppData()
  const { call } = routeHarness<WindowConnection>((router) => {
    bound = routeWorkflowRuns(router, {
      claimTicket: freeTickets,
      trackActivity: () => ({ dispose: () => undefined }),
      boardConfig: jsonBoardConfig(appData),
      registry,
      files: memoryFiles({}),
      workflows: jsonWorkflows(appData),
      git: { workflow: { head: async () => ({ reason: 'failed' }) } },
      ...more
    } as unknown as Parameters<typeof routeWorkflowRuns>[1])
  })
  for (const { page } of [...pages]) await call(workflowRuns.list, undefined, page)
  return pages
}

it('nimmt je Umgebung einen Platz an der einen Fastlane und merkt, wenn ihr Fenster schließt', async () => {
  const pages = await opened()
  expect(seen.created).toBe(1)
  expect(seen.places.map(({ environment }) => environment)).toEqual(['/eins', '/zwei'])
  pages.pop()
  expect(seen.places.map(({ open }) => open())).toEqual([true, false])
})

it('setzt den Ticket-Autopiloten jeder Umgebung an die Fastlane (workflows/89)', async () => {
  const join = vi.fn()
  const ticketLane = vi.fn((_root: string, _sessions: unknown, _usable: () => boolean) => ({
    join,
    read: () => ({ runs: [], ready: [] }),
    touch: () => undefined
  }))
  const haltSessions = { look: vi.fn(), end: vi.fn(), wake: vi.fn() }
  let checking = true
  await opened({
    autopilot: { ticketLane },
    workflowActors: { executors: [], authority: {}, haltSessions, checking: () => checking }
  })
  expect(ticketLane.mock.calls.map(([root, sessions]) => [root, sessions])).toEqual([
    ['/eins', haltSessions],
    ['/zwei', haltSessions]
  ])
  expect(join).toHaveBeenCalledTimes(2)
  const usable = ticketLane.mock.calls[0]![2]
  expect(usable()).toBe(false)
  checking = false
  expect(usable()).toBe(true)
})
