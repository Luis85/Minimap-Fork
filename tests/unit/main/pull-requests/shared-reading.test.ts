/** Wer einen laufenden Abruf teilt (git/14): nur, wer denselben lokalen Stand vor sich hat. */
import { expect, it, vi } from 'vitest'
import type { PrStand } from '@src/main/ports/pull-request-git'
import type { PrInspection } from '@src/shared/pull-requests'
import { absolutePath } from '@src/shared/brands'
import { memoryFiles } from '@tests/fakes/memory-files'
import { codex, owner } from '@tests/support/agent-api-example'
import { gateOfPullRequests } from '@tests/support/pull-request-operations'
import { BASE, HEAD, recorded } from '@tests/support/pull-request-records'
import { pullRequestService } from '@tests/support/pull-request-service'

const environment = absolutePath('/projekt')
const inspection: PrInspection = {
  head: HEAD,
  base: BASE,
  dirty: false,
  diff: '',
  commits: [],
  checks: [],
  comments: []
}

function world() {
  let local = 'alter Stand'
  const waiting: (() => void)[] = []
  const stand = vi.fn(async (): Promise<{ value: PrStand } | { reason: 'unavailable' }> => ({
    value: { key: local, compared: { value: { ...inspection, diff: local } } }
  }))
  const inspect = vi.fn(async (_env: string, _pr: unknown, _signal?: AbortSignal, known?: PrStand) => {
    await new Promise<void>((go) => waiting.push(go))
    return known?.compared ?? { reason: 'offline' as const }
  })
  const fetchCommits = vi.fn(async () => ({ value: true as const }))
  const given = {
    files: memoryFiles(recorded('pr-eins').file),
    remote: { stand, inspect, fetchCommits }
  }
  const service = pullRequestService(given)
  const gate = gateOfPullRequests(given, undefined, service)
  const call = { operation: 'pull-requests.inspect', input: { id: 'pr-eins' } }
  return {
    ...{ stand, inspect, service },
    commit: () => (local = 'neuer Stand'),
    agent: () => gate.answer({ ...call, caller: { ...codex, environment } }),
    window: () => gate.forWindow.answer({ ...call, caller: { ...owner, environment } } as never),
    calls: (count: number) => expect.poll(() => inspect.mock.calls.length).toBe(count),
    go: () => waiting.splice(0).forEach((end) => end())
  }
}

it('nach einem Commit bekommt der nächste den neuen Stand, nicht den laufenden Abruf eines anderen', async () => {
  const { agent, window, commit, calls, go } = world()
  const before = agent()
  await calls(1)
  commit()
  const after = window()
  await calls(2)
  go()
  expect(await before).toMatchObject({ value: { diff: 'alter Stand' } })
  expect(await after).toMatchObject({ value: { diff: 'neuer Stand' } })
})

it('ohne Änderung bleibt es ein Abruf, und jeder liest den lokalen Stand selbst', async () => {
  const { agent, window, stand, inspect, calls, go } = world()
  const both = [agent(), window()]
  await calls(1)
  await expect.poll(() => stand.mock.calls.length).toBe(2)
  await new Promise((resolve) => setTimeout(resolve, 50))
  go()
  for (const answer of await Promise.all(both)) expect(answer).toMatchObject({ value: { diff: 'alter Stand' } })
  expect(inspect).toHaveBeenCalledOnce()
})

it('nach „Commits holen“ beginnt ein neuer Abruf', async () => {
  const { agent, window, service, calls, go } = world()
  const before = agent()
  await calls(1)
  expect(await service.fetchCommits(environment, 'pr-eins')).toEqual({ value: true })
  const after = window()
  await calls(2)
  go()
  expect(await Promise.all([before, after])).toHaveLength(2)
})

it('lässt sich der lokale Stand nicht lesen, steht der Grund da, und niemand fragt die Plattform', async () => {
  const { agent, stand, inspect } = world()
  stand.mockResolvedValue({ reason: 'unavailable' })
  expect(await agent()).toEqual({ reason: 'unavailable' })
  expect(inspect).not.toHaveBeenCalled()
})
