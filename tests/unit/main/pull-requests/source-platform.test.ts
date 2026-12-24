/** Die Plattform aus einer Erweiterung (azure-devops/06): Anbieter je Aufruf, Abbruch und Einzelheiten. */
import { expect, it, vi } from 'vitest'
import { sourcePlatform } from '@src/main/pull-requests'
import { absolutePath } from '@src/shared/brands'
import type { ImplOf } from '@src/shared/capabilities'
import type { PrInspection, PullRequest } from '@src/shared/pull-requests'

type Source = ImplOf<'pull-request-source', 'main'>
const root = absolutePath('/repo')
const repository = 'nordlicht/App/app'
const head = 'a'.repeat(40)
const base = 'b'.repeat(40)
const pr: PullRequest = {
  id: 'eins',
  title: 'CSV',
  description: 'Der volle Text',
  stage: null,
  assignees: [],
  branch: 'feature/csv',
  base: 'main',
  worktree: null,
  contextId: null,
  platform: { kind: 'azure-devops', number: 12, url: '', draft: false, head, labels: [], author: 'Alex', repository },
  merged: false,
  closed: false,
  blockers: [],
  tickets: [],
  favorite: false,
  notes: [],
  approval: null,
  local: false
}
const local: PrInspection = { head, base, dirty: true, diff: '+a', commits: ['a'], checks: [], comments: [] }

const passed = { name: 'Build', state: 'passed', required: true } as const
const checks = { items: [passed], complete: true }

function setup() {
  const provider = {
    list: vi.fn<Source['list']>(async () => ({ value: { items: [pr], login: null } })),
    inspect: vi.fn<Source['inspect']>(async () => ({
      value: { pr, base, comments: ['Alex · Gut'], login: 'Kim', checks }
    })),
    cancel: vi.fn<Source['cancel']>(async () => ({ value: undefined }))
  }
  const current: { source: Source | undefined } = { source: provider }
  return { provider, current, platform: sourcePlatform(() => current.source, root) }
}

it('fragt den Anbieter bei jedem Aufruf neu; ist die Erweiterung aus, steht das als Grund da', async () => {
  const { provider, current, platform } = setup()
  expect(await platform.list(repository)).toEqual({ value: { items: [pr], login: null } })
  current.source = undefined
  expect(await platform.list(repository)).toEqual({ reason: 'switched-off' })
  expect(await platform.inspect(repository, pr)).toEqual({ reason: 'switched-off' })
  expect(provider.list).toHaveBeenCalledOnce()
  expect(provider.inspect).not.toHaveBeenCalled()
})
it('erkennt nur ein Repository von Azure DevOps', () => {
  const { platform } = setup()
  expect(platform.repositoryOf('https://dev.azure.com/nordlicht/App/_git/app')).toBe(repository)
  expect(platform.repositoryOf('https://github.com/nordlicht/app')).toBeUndefined()
})
it('beendet beim Anbieter genau den eigenen Aufruf', async () => {
  const { provider, platform } = setup()
  provider.list.mockImplementation(() => new Promise(() => {}))
  const stop = new AbortController()
  void platform.list(repository, stop.signal, [7])
  const call = provider.list.mock.calls[0]?.[0]
  expect(call).toMatchObject({ environment: root, numbers: [7] })
  stop.abort()
  expect(provider.cancel).toHaveBeenCalledExactlyOnceWith({ call: call?.call })
  expect(await platform.list(repository, stop.signal)).toEqual({ reason: 'cancelled' })
  expect(provider.list).toHaveBeenCalledOnce()
})
it('nennt ohne lokale Commits den fehlenden Diff und bringt die volle Beschreibung', async () => {
  const { platform } = setup()
  expect(await platform.inspect(repository, pr)).toMatchObject({
    value: { head, base, description: 'Der volle Text', comments: ['Alex · Gut'], diff: '', diffMissing: true }
  })
})
it('ergänzt den lokalen Vergleich nur beim selben Stand', async () => {
  const { platform } = setup()
  const same = await platform.inspect(repository, pr, local)
  expect(same).toMatchObject({ value: { dirty: true, diff: '+a', comments: ['Alex · Gut'], login: 'Kim' } })
  expect(same).not.toHaveProperty('value.diffMissing')
  const moved = { ...local, head: 'c'.repeat(40) }
  expect(await platform.inspect(repository, pr, moved)).toEqual({ value: moved })
})
it('nennt Checks und ob sie bestanden sind; unvollständig gelesen ist das unbekannt', async () => {
  const { provider, platform } = setup()
  expect(await platform.inspect(repository, pr)).toMatchObject({ value: { checks: [passed], checksPassed: true } })
  const answer = { pr, base, comments: [], login: null }
  provider.inspect.mockResolvedValueOnce({ value: { ...answer, checks: { items: [passed], complete: false } } })
  const partial = await platform.inspect(repository, pr)
  expect(partial).toMatchObject({ value: { checks: [passed] } })
  expect(partial).not.toHaveProperty('value.checksPassed')
  provider.inspect.mockResolvedValueOnce({ value: { ...answer, checks: { items: [], complete: true } } })
  expect(await platform.inspect(repository, pr)).toMatchObject({ value: { checks: [], checksPassed: false } })
})
it('fragt nichts für einen PR eines anderen Repositorys', async () => {
  const { provider, platform } = setup()
  expect(await platform.inspect('anders/App/app', pr)).toEqual({ reason: 'stale' })
  expect(provider.inspect).not.toHaveBeenCalled()
})
it('gibt offene Threads und den Stand der Checks für die Liste mit', async () => {
  const { provider, platform } = setup()
  const signals = { ci: 'unknown', requested: false, changesRequested: false, unresolved: 2, partial: false } as const
  const known = { ...pr, platform: { ...pr.platform!, signals } }
  const failed = { ...passed, state: 'failed' } as const
  for (const [given, ci] of [
    [checks, 'passed'],
    [{ items: [failed], complete: false }, 'failed'],
    [{ items: [{ ...passed, state: 'running' as const }], complete: true }, 'pending'],
    [{ items: [passed], complete: false }, 'unknown'],
    [{ items: [], complete: true }, 'unknown']
  ] as const) {
    const answer = { pr: known, base, comments: [], login: null, checks: { ...given, items: [...given.items] } }
    provider.inspect.mockResolvedValueOnce({ value: answer })
    expect(await platform.inspect(repository, pr)).toMatchObject({ value: { signals: { unresolved: 2, ci } } })
  }
})
it('schreibt noch nichts', async () => {
  const { platform } = setup()
  const action = { kind: 'merge', id: 'eins', head, base, strategy: 'merge' } as const
  expect(await platform.merge(repository, pr, action)).toEqual({ reason: 'unsupported' })
  expect(await platform.account(repository)).toBeUndefined()
})
