/** Die Route der Agenten-Verwaltung: die Agenten der Umgebung des Fensters, jede Änderung an jedes Fenster. */
import { describe, expect, it, vi } from 'vitest'
import { routeMinimapAgents } from '@src/main/ipc/routes/minimap-agents'
import { absolutePath } from '@src/shared/brands'
import { minimapAgents as contract, type AgentOverview } from '@src/shared/contract/minimap-agents'
import { fakePage } from '@tests/fakes/connection'
import { routeHarness } from '@tests/support/route-harness'

const root = absolutePath('/projects/demo')
const agent: AgentOverview = {
  id: 'assistant',
  name: 'Minimap',
  status: 'brain-failed',
  fault: 'rate-limited',
  brain: true,
  why: { at: 1, steps: [{ kind: 'fact', predicate: 'thought-ended', holds: true }] }
}

describe('Route der Agenten-Verwaltung', () => {
  it('nennt die Agenten der Umgebung und meldet Änderungen nur Fenstern mit einer', async () => {
    const shown = fakePage(1)
    const start = fakePage(2)
    const listeners = new Set<() => void>()
    const overview = vi.fn(async () => [agent])
    const agents = {
      overview,
      onChange(listener: () => void) {
        listeners.add(listener)
        return { dispose: () => void listeners.delete(listener) }
      }
    }
    const registry = {
      pages: () => [shown, start],
      environmentOf: (page: { id: unknown }) => (page.id === shown.id ? { path: root } : null)
    }
    let route: { dispose(): void } | undefined
    const harness = routeHarness((router) => {
      route = routeMinimapAgents(router, agents, registry as never)
      return route
    })
    expect(await harness.call(contract.list, undefined, shown)).toEqual([agent])
    expect(await harness.call(contract.list, undefined, start)).toEqual([])
    expect(overview).toHaveBeenCalledExactlyOnceWith(root)
    for (const listener of listeners) listener()
    await vi.waitFor(() => expect(shown.send).toHaveBeenCalledWith(contract.changed.channel, [agent]))
    expect(start.send).not.toHaveBeenCalled()
    route!.dispose()
    expect(listeners.size).toBe(0)
  })

  it('hat ohne Laufzeit keine Agenten', async () => {
    const harness = routeHarness((router) =>
      routeMinimapAgents(router, undefined, { pages: () => [], environmentOf: () => ({ path: root }) } as never)
    )
    expect(await harness.call(contract.list, undefined, fakePage(1))).toEqual([])
  })
})
