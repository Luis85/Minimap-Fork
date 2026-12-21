import { expect, it, vi } from 'vitest'
import { projectMap } from '@src/shared/contract/project-map'
import { absolutePath } from '@src/shared/brands'
import { fakePage } from '@tests/fakes/connection'
import { memoryFiles } from '@tests/fakes/memory-files'
import { session } from '@tests/unit/builders'
import { allRoutes } from './all-routes'

it('liest 150 Sessions einmal je Stand, bündelt Änderungen und beendet das Abo', async () => {
  const path = absolutePath('/a')
  let active = true
  const page = fakePage(1)
  const environmentSessions = vi.fn(async () =>
    Array.from({ length: 150 }, (_, i) => session({ id: String(i), status: 'free' }))
  )
  let refresh: ((root: string) => void) | undefined
  const subscription = () => ({ dispose: vi.fn() })
  const route = allRoutes({
    files: memoryFiles({}),
    registry: { environmentOf: () => (active ? { path } : null) },
    list: { environmentSessions, onListed: subscription },
    nativeSessions: {
      overview: { list: () => ({ sessions: [] }), onChanged: subscription },
      mailProviders: [],
      observe: subscription
    },
    worktrees: {
      viewsOf: () => [],
      onViewsChanged: (fn: (root: string) => void) => {
        refresh = fn
        return subscription()
      }
    },
    workContexts: { projectId: async () => ({ reason: 'missing' }), onFacts: subscription, onSettled: subscription },
    autopilot: { stateOf: () => ({ runs: [] }) },
    board: { read: async () => ({ features: [], tickets: [] }), watch: { onSnapshot: subscription } }
  })
  const data = await route.call(projectMap.show, { days: 30 }, page)
  expect('nodes' in data && data.nodes.filter((n) => n.stage === 'session')).toHaveLength(150)
  expect(environmentSessions).toHaveBeenCalledTimes(1)
  refresh?.(path)
  refresh?.(path)
  await vi.waitFor(() => expect(page.send.mock.calls.some(([name]) => name === projectMap.snapshot.channel)).toBe(true))
  expect(environmentSessions).toHaveBeenCalledTimes(2)
  await route.call(projectMap.hide, undefined, page)
  refresh?.(path)
  active = false
  expect(await route.call(projectMap.show, { days: 30 }, page)).toEqual({ reason: 'no-environment' })
  expect(environmentSessions).toHaveBeenCalledTimes(2)
})
