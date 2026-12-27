// Die Fähigkeiten `pull-request-view` und `pull-request-sessions` der Erweiterung Pull Requests (remote-control/12, 13):
// Liste ohne Netz, Einzelheiten erst auf Nachfrage, Ort und Verknüpfung, nichts davon nach dem Abschalten.
import { setImmediate } from 'node:timers/promises'
import { deferred } from '@tests/support/deferred'
import { expect, it, vi } from 'vitest'
import { createCapabilities } from '@src/main/ipc/plugins/capabilities'
import { pullRequestsMain } from '@src/main/ipc/plugins/pull-requests'
import { jsonPullRequests } from '@src/main/adapters/app-data/pull-request-profile'
import { jsonWorkflows } from '@src/main/adapters/app-data/workflow-profile'
import { newRecord, writeRecord } from '@src/main/pull-requests/records'
import { pullRequestSessions } from '@src/main/ipc/plugins/pull-requests/sessions'
import type { PullRequestGit } from '@src/main/ports/pull-request-git'
import { absolutePath } from '@src/shared/brands'
import { checkedAnswer } from '@src/shared/capabilities/checked'
import { pullRequestSessions as sessionsSpec } from '@src/shared/capabilities/pull-request-sessions'
import { pullRequestView as viewSpec } from '@src/shared/capabilities/pull-request-view'
import { memoryAppData } from '@tests/fakes/app-data'
import { fakeGit } from '@tests/fakes/git'
import { memoryFiles } from '@tests/fakes/memory-files'
import { routeHarness } from '@tests/support/route-harness'
import { startSwitched } from '@tests/support/switched-plugins'

const root = absolutePath('/shop')
const ticket = '.scratch/export/issues/04-csv.md'

const csv = () =>
  newRecord('pr-csv', {
    title: 'CSV-Export',
    description: 'Exportiert Listen.',
    branch: 'csv',
    base: 'main',
    tickets: [ticket],
    contextId: 'a'
  })

function setup(text?: string) {
  const pr = csv()
  const without = { ...pr, id: 'pr-ohne', branch: 'ohne' }
  const done = { ...pr, id: 'pr-alt', branch: 'alt', merged: true }
  const git = fakeGit()
  git.workflow.listWorktrees = async () => ({
    value: 'worktree /shop\nHEAD ' + 'a'.repeat(40) + '\nbranch refs/heads/csv\n\n'
  })
  git.nativeFolders.list = async () => ({ value: [{ path: root, key: 'k', busy: false }] })
  const remote = {
    inspect: vi.fn<PullRequestGit['inspect']>(async () => ({ reason: 'offline' })),
    sync: vi.fn<PullRequestGit['sync']>(),
    run: vi.fn<PullRequestGit['run']>(),
    interact: vi.fn<NonNullable<PullRequestGit['interact']>>()
  }
  const { appData } = memoryAppData()
  const core = {
    git,
    files: memoryFiles({
      '.minimap/pull-requests/pr-csv.md': text ?? writeRecord(pr),
      '.minimap/pull-requests/pr-ohne.md': writeRecord(without),
      '.minimap/pull-requests/pr-alt.md': writeRecord(done),
      [ticket]: '# 04: CSV schreiben\n\n**Status:** resolved\n'
    }),
    prProfile: jsonPullRequests(appData),
    workflows: jsonWorkflows(appData),
    workContexts: { projectId: async () => ({ value: 'projekt' }) },
    board: {},
    boardConfig: { read: (_root: string, defaults: unknown) => ({ value: defaults }) },
    ports: { pullRequestGit: remote },
    autopilot: { touch: vi.fn() },
    settings: { get: () => 5, onSet: () => () => {} },
    registry: { environmentOf: () => null },
    ...{ agentGate: {}, scopes: {} }
  }
  const capabilities = createCapabilities(() => ['pull-requests'])
  let running = new Map() as ReturnType<typeof startSwitched>
  routeHarness((router) => {
    running = startSwitched([pullRequestsMain], router, core as never, { error: vi.fn() }, { capabilities })
  })
  return {
    remote,
    git,
    view: () => capabilities.get('pull-request-view'),
    sessions: () => capabilities.get('pull-request-sessions'),
    off: () => running.get('pull-requests')!.dispose()
  }
}

it('liest die offenen Pull Requests vom Rechner, ohne GitHub zu fragen', async () => {
  const { view, remote } = setup()
  expect(await view()!.list({ root })).toEqual({
    value: {
      project: 'projekt',
      items: [
        expect.objectContaining({ id: 'pr-csv', title: 'CSV-Export', updatedAt: expect.any(Number) }),
        expect.objectContaining({ id: 'pr-ohne' })
      ],
      syncedAt: null
    }
  })
  for (const call of Object.values(remote)) expect(call).not.toHaveBeenCalled()
})

it('zeigt ohne GitHub Beschreibung und Tickets mit Spalte und nennt den Grund', async () => {
  const { view, remote } = setup()
  const read = await view()!.read({ signal: new AbortController().signal, root, id: 'pr-csv' })
  expect(read).toMatchObject({
    value: {
      glance: { id: 'pr-csv' },
      view: {
        description: expect.stringContaining('Exportiert Listen.'),
        tickets: { items: [{ name: 'export/04 CSV schreiben', state: 'Geschlossen' }], total: 1 },
        problem: 'offline'
      }
    }
  })
  expect(remote.inspect).toHaveBeenCalledOnce()
  expect(await view()!.read({ signal: new AbortController().signal, root, id: 'fremd' })).toEqual({ reason: 'missing' })
})

it('teilt den laufenden Netzabruf für gleichzeitige Geräteansichten desselben Pull Requests', async () => {
  const { view, remote } = setup()
  const started = deferred<void>()
  const release = deferred<void>()
  remote.inspect.mockImplementation(async () => {
    started.resolve()
    await release.promise
    return { reason: 'offline' }
  })
  const requests = Array.from({ length: 12 }, () =>
    view()!.read({ signal: new AbortController().signal, root, id: 'pr-csv' })
  )
  await started.promise
  // Die übrigen Leser dürfen bis zum Netzabruf aufschließen.
  await setImmediate()
  release.resolve()
  for (const result of await Promise.all(requests))
    expect(result).toMatchObject({ value: { glance: { id: 'pr-csv' }, view: { problem: 'offline' } } })
  expect(remote.inspect).toHaveBeenCalledOnce()
})

it('bricht den Plattformabruf mit der Geräteansicht ab', async () => {
  const { view, remote } = setup()
  const device = new AbortController()
  const started = deferred<void>()
  const release = deferred<void>()
  remote.inspect.mockImplementation(async () => {
    started.resolve()
    await release.promise
    return { reason: 'offline' }
  })
  const answer = view()!.read({ root, id: 'pr-csv', signal: device.signal })
  try {
    await started.promise
    const platform = remote.inspect.mock.calls[0]![2]!
    expect(platform.aborted).toBe(false)
    device.abort()
    expect(await answer).toEqual({ reason: 'unavailable' })
    expect(platform.aborted).toBe(true)
  } finally {
    release.resolve()
  }
})

it('bietet nach dem Abschalten nichts mehr an', () => {
  const { view, sessions, off } = setup()
  expect([view(), sessions()]).not.toContain(undefined)
  off()
  expect([view(), sessions()]).toEqual([undefined, undefined])
})

it('nennt den Worktree, in dem der Branch jetzt liegt, und die verknüpften Sessions, ohne GitHub zu fragen', async () => {
  const { sessions, remote, git } = setup()
  const offer = sessions()!
  expect(await offer.place({ root, id: 'pr-csv' })).toEqual({ value: { worktree: '/shop', sessions: [] } })
  expect(await offer.place({ root, id: 'pr-ohne' })).toEqual({ value: { worktree: null, sessions: [] } })
  for (const id of ['pr-alt', 'fremd']) expect(await offer.place({ root, id })).toEqual({ reason: 'missing' })
  // Derselbe Ordner, inzwischen auf einem anderen Branch.
  git.workflow.listWorktrees = async () => ({
    value: 'worktree /shop\nHEAD ' + 'a'.repeat(40) + '\nbranch refs/heads/anderer\n\n'
  })
  expect(await offer.place({ root, id: 'pr-csv' })).toEqual({ value: { worktree: null, sessions: [] } })
  for (const call of Object.values(remote)) expect(call).not.toHaveBeenCalled()
})

it('verknüpft eine Session einmal, auch bei zwei Aufrufen, und keine mit einem fehlenden Pull Request', async () => {
  const offer = setup().sessions()!
  const link = (id: string, session: string) => offer.link({ root, id, session })
  expect([await link('pr-csv', 's1'), await link('pr-csv', 's1'), await link('pr-csv', 's2')]).toEqual([
    { value: true },
    { value: true },
    { value: true }
  ])
  expect(await offer.place({ root, id: 'pr-csv' })).toMatchObject({ value: { sessions: ['s1', 's2'] } })
  expect(await link('fremd', 's1')).toEqual({ reason: 'missing' })
})

it('wartet mit der Verknüpfung, solange eine andere Aktion läuft, aber nicht endlos', async () => {
  const list = vi.fn(async () => ({ reason: 'busy' as const }))
  const wait = vi.fn(async () => undefined)
  const offer = pullRequestSessions({ list, change: vi.fn(), place: vi.fn() }, wait)
  expect(await offer.link({ root, id: 'pr-csv', session: 's1' })).toEqual({ reason: 'busy' })
  expect(list).toHaveBeenCalledTimes(4)
  expect(wait.mock.calls).toEqual([[200], [600], [1500]])
})

const damage = { kind: 'syntax', file: '.minimap/pull-requests/pr-csv.md', folder: '/privat/zweite-kopie' } as const
const localReasons = ['copies', 'damaged'] as const
const selected = { root, id: 'pr-csv' }
const session = { ...selected, session: 's1' }
const current = () => ({ value: { items: [csv()], login: null, syncedAt: null, invalid: 0, revision: 1 } })

it('unterscheidet auch bei der Schreibsperre eine intakte Akte in neuerer Fassung', async () => {
  const text = writeRecord(csv()).replace('schema_version: 3', 'schema_version: 99')
  const { view, sessions, remote } = setup(text)
  const answer = await view()!.read({ ...selected, signal: new AbortController().signal })
  expect(answer).toMatchObject({
    value: { glance: { damage: 'newer-version' }, view: { problem: 'damaged' } }
  })
  expect(await sessions()!.place(selected)).toEqual({ reason: 'damaged' })
  expect(JSON.stringify(answer)).not.toContain('pr-csv.md')
  expect(remote.inspect).not.toHaveBeenCalled()
})

it.each(localReasons)('place gibt den lokalen Grund ohne Datei und Ordner durch den Vertrag: %s', async (reason) => {
  const place = vi.fn(async () => ({ reason, damage }))
  const offer = pullRequestSessions({ place, change: vi.fn(), list: vi.fn() })
  const answer = await offer.place(selected)
  const log = { error: vi.fn() }
  expect(answer).toEqual({ reason })
  expect(checkedAnswer('place', sessionsSpec.main.methods.place, answer, log)).toEqual({ reason })
  expect(log.error).not.toHaveBeenCalled()
})

it.each(localReasons)(
  'link gibt den lokalen Grund ohne Datei und Ordner nach einem erneuten Versuch durch: %s',
  async (reason) => {
    const change = vi.fn<Parameters<typeof pullRequestSessions>[0]['change']>(async () => ({ reason, damage }))
    change.mockResolvedValueOnce({ reason: 'stale' })
    const wait = vi.fn(async () => undefined)
    const list = vi.fn(async () => current())
    const offer = pullRequestSessions({ list, change, place: vi.fn() }, wait)
    const answer = await offer.link(session)
    const log = { error: vi.fn() }
    expect(answer).toEqual({ reason })
    expect(checkedAnswer('link', sessionsSpec.main.methods.link, answer, log)).toEqual({ reason })
    expect(log.error).not.toHaveBeenCalled()
    expect(change).toHaveBeenCalledTimes(2)
    expect(wait.mock.calls).toEqual([[200]])
  }
)

it.each(localReasons)(
  'view hält den lokalen Grund in den Einzelheiten und lässt Schadensdaten weg: %s',
  async (reason) => {
    const { view, remote } = setup()
    const refused = { reason, damage }
    remote.inspect.mockResolvedValue(refused)
    const answer = await view()!.read({ ...selected, signal: new AbortController().signal })
    const log = { error: vi.fn() }
    expect(answer).toMatchObject({
      value: {
        glance: { id: 'pr-csv', title: 'CSV-Export' },
        view: { problem: reason, description: expect.stringContaining('Exportiert Listen.') }
      }
    })
    expect(checkedAnswer('read', viewSpec.main.methods.read, answer, log)).toEqual(answer)
    expect(log.error).not.toHaveBeenCalled()
    expect(JSON.stringify(answer)).not.toContain(damage.file)
    expect(JSON.stringify(answer)).not.toContain(damage.folder)
  }
)

it.each([
  ['missing', 'missing', 'missing'],
  ['conflict', 'conflict', 'unavailable'],
  ['invalid', 'unavailable', 'unavailable']
] as const)('place und link behalten die bestehende Zuordnung für %s', async (reason, at, linked) => {
  const refuse = vi.fn(async () => ({ reason, damage }))
  const wait = vi.fn(async () => undefined)
  const offer = pullRequestSessions({ list: vi.fn(async () => current()), change: refuse, place: refuse }, wait)
  expect(await offer.place(selected)).toEqual({ reason: at })
  expect(await offer.link(session)).toEqual({ reason: linked })
  expect(wait).not.toHaveBeenCalled()
})
