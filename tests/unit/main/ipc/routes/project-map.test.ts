import { expect, it, vi } from 'vitest'
import { projectMap } from '@src/shared/contract/project-map'
import { absolutePath } from '@src/shared/brands'
import { fakePage } from '@tests/fakes/connection'
import { memoryFiles } from '@tests/fakes/memory-files'
import { session } from '@tests/unit/builders'
import { allRoutes } from './all-routes'

function setup(disabled = false) {
  const path = absolutePath('/a')
  let active = true
  const page = fakePage(1)
  const environmentList = vi.fn(async () => ({
    revision: 1,
    unavailable: disabled,
    sessions: Array.from({ length: 150 }, (_, i) => session({ id: String(i), status: 'free' }))
  }))
  let refresh: ((root: string) => void) | undefined
  const subscription = () => ({ dispose: vi.fn() })
  const projectId = vi.fn(async () => ({ reason: 'missing' }))
  const listWorktrees = vi.fn(async () => ({ value: '' }))
  const route = allRoutes({
    settings: { get: () => (disabled ? ['pull-requests'] : []), onSet: () => () => {} },
    git: { workflow: { listWorktrees }, nativeFolders: { list: async () => ({ value: [] }) } },
    files: memoryFiles({}),
    registry: { environmentOf: () => (active ? { path } : null) },
    list: { environmentList, onListed: subscription },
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
    workContexts: { projectId, onFacts: subscription, onSettled: subscription },
    autopilot: { stateOf: () => ({ runs: [] }) },
    board: { read: async () => ({ features: [], tickets: [] }), watch: { onSnapshot: subscription } }
  })
  return {
    route,
    path,
    page,
    projectId,
    listWorktrees,
    environmentList,
    touch: () => refresh?.(path),
    close: () => {
      active = false
    }
  }
}
it('schließt gesperrte Anbieter aus und liest bei abgeschalteter Erweiterung keine PR-Dateien', async () => {
  const { route, page, listWorktrees, projectId } = setup(true)
  const result = await route.call(projectMap.show, { days: 30 }, page)
  expect(result).toMatchObject({ nodes: [] })
  expect(listWorktrees).not.toHaveBeenCalled()
  expect(projectId).not.toHaveBeenCalled()
})
it('liest 150 Sessions einmal je Stand, bündelt Änderungen und beendet das Abo', async () => {
  const { route, page, projectId, listWorktrees, environmentList, touch, close } = setup()
  const data = await route.call(projectMap.show, { days: 30 }, page)
  expect('nodes' in data && data.nodes.filter((n) => n.stage === 'session')).toHaveLength(150)
  expect(environmentList).toHaveBeenCalledTimes(1)
  expect(projectId).not.toHaveBeenCalled()
  expect(listWorktrees).toHaveBeenCalledTimes(1)
  touch()
  touch()
  await vi.waitFor(() => expect(page.send.mock.calls.some(([name]) => name === projectMap.snapshot.channel)).toBe(true))
  expect(environmentList).toHaveBeenCalledTimes(2)
  await route.call(projectMap.hide, undefined, page)
  touch()
  close()
  expect(await route.call(projectMap.show, { days: 30 }, page)).toEqual({ reason: 'no-environment' })
  expect(environmentList).toHaveBeenCalledTimes(2)
})
