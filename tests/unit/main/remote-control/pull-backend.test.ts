/** Je Aufruf genau ein geprüftes Projekt. Weitere Worktrees dürfen die Prüfung nicht ausweiten. */
import { unreadHere } from '@tests/fakes/pull-views'
import { noCredentials } from '@tests/fakes/no-credentials'
import { expect, it, vi } from 'vitest'
import { phoneNames, projectIds, sessionIds } from '@src/main/device-sessions/phone-ids'
import { createPullBackend } from '@src/main/device-sessions/pull-backend'
import { pullSessionAccess } from '@src/main/device-sessions/pull-sessions'
import { remotePulls } from '@src/main/device-sessions/pulls'
import type { PullViews, PullSessions } from '@src/main/device-sessions/sources'
import { remoteSessions } from '@src/main/device-sessions/visible-sessions'
import { absolutePath } from '@src/shared/brands'
import type { PrGlance, PrView } from '@src/shared/pull-request-view'
import { deferred } from '@tests/support/deferred'
import { sid } from '@tests/fakes/session-id'
import { nativeComputer } from './native-computer'

const glance: PrGlance = {
  id: 'pr',
  title: 'Release',
  stage: null,
  draft: false,
  review: false,
  blocked: false,
  blockers: []
}
const view: PrView = {
  author: 'Kim',
  description: 'Status',
  assignees: [],
  branch: 'feature',
  base: 'main',
  checks: [{ name: 'Linux', state: 'passed' }],
  tickets: { items: [{ name: 'Release vorbereiten', state: 'Prüfung' }], total: 1 }
}

function setup() {
  const { sessions, sources, a, b, other } = nativeComputer()
  const pages = [a, b, other].map((page, index) => ({
    page,
    environment: { path: absolutePath('/repo' + index), name: 'Projekt ' + index }
  }))
  sources.registry = { environmentPages: () => pages }
  const blocked = new Set<string>()
  sources.dataFolder = { ...noCredentials, closed: async (path) => blocked.has(path) }
  const list = vi.fn<PullViews['list']>(async ({ root }) => ({
    value: { project: root === '/repo2' ? 'other' : 'same', items: [glance], syncedAt: null }
  }))
  const past = vi.fn<PullViews['past']>(async ({ root, from }) => ({
    value: {
      project: root === '/repo2' ? 'other' : 'same',
      items: [{ ...glance, id: 'alt' + from, done: 'merged' }],
      ...(from === 0 && { next: 30 })
    }
  }))
  const read = vi.fn<PullViews['read']>(async () => ({ value: { glance, view } }))
  const ticket = vi.fn<PullViews['ticket']>(async ({ path }) =>
    path === 'a.md'
      ? { value: { title: 'A', markdown: '---\nstage: build\n---\n# 01: A\n\nText' } }
      : { reason: 'missing' }
  )
  const place = vi.fn<PullSessions['place']>(async ({ root }) => ({
    value: { worktree: root, branch: 'feature', sessions: [] }
  }))
  const nothing = async () => ({ value: [] })
  sources.pullSessions = () => ({ place, places: nothing, known: nothing, link: vi.fn(), unlink: vi.fn() })
  const local = vi.fn<typeof sources.list.environmentList>(async (path) => ({
    revision: 1,
    sessions: [{ id: sid('a'), cwd: path, status: 'running', archived: false, lastActivity: 1 }]
  }))
  const elsewhere = vi.fn(async () => [])
  sources.list.environmentList = local
  sources.list.runningElsewhere = elsewhere
  const remote = remoteSessions(sessions, sources, () => false)
  const current = () => true
  const projects = projectIds(remote, current, phoneNames('schluessel'))
  const pulls = remotePulls({
    source: () => ({ list, past, ...unreadHere, ticket, read, refresh: async () => ({ value: {} }) }),
    handover: () => undefined,
    renewed: async () => undefined,
    handToAutopilot: async (_target, work) => work(),
    chatsOn: async () => new Map(),
    own: sources.pullOrder,
    remote,
    nameOf: phoneNames('schluessel'),
    current,
    now: sources.clock.now
  })
  const ids = sessionIds(phoneNames('schluessel'))
  const access = pullSessionAccess({
    sources,
    sessions,
    remote,
    targetOf: pulls.targetOf,
    at: pulls.at,
    handedIn: pulls.handedIn,
    idOf: ids.idOf,
    projectOf: projects.idOf
  })
  const backend = createPullBackend(pulls, access, projects, undefined)
  const [first, copy, third] = projects.list().map((p) => p.id) as [string, string, string]
  return { backend, first, copy, third, list, past, read, ticket, place, local, elsewhere, blocked, pages }
}

it('liest nur in der zum Projekt gehörenden Arbeitskopie und zeigt dort Checks, Tickets und Sessions', async () => {
  const { backend, first, third, list, read, place, local, elsewhere } = setup()
  const { id } = (await backend.list(first)).rows[0]!
  expect(list).toHaveBeenCalledExactlyOnceWith({ root: '/repo0' })
  expect(await backend.inspect(third, id, new AbortController().signal)).toBeUndefined()
  expect(await backend.inspect(first, crypto.randomUUID(), new AbortController().signal)).toBeUndefined()
  expect(read).not.toHaveBeenCalled()
  expect(place).not.toHaveBeenCalled()
  const result = await backend.inspect(first, id, new AbortController().signal)
  expect(result).toMatchObject({
    details: { row: { id }, view: { checks: view.checks, tickets: view.tickets } },
    sessions: { worktree: true, startIn: first, sessions: [expect.any(String)] }
  })
  expect(JSON.stringify(result)).not.toContain('/repo')
  expect(local).toHaveBeenCalledExactlyOnceWith('/repo0')
  expect(elsewhere).not.toHaveBeenCalled()
  expect(read).toHaveBeenCalledExactlyOnceWith({ root: '/repo0', id: 'pr', signal: expect.any(AbortSignal) })
  expect(place).toHaveBeenCalledExactlyOnceWith({ root: '/repo0', id: 'pr' })
})

it('nennt das Projekt schon im ersten Stand, bevor die Plattform antwortet', async () => {
  const { backend, first } = setup()
  const { id } = (await backend.list(first)).rows[0]!
  expect(await backend.readAtOnce(id)).toMatchObject({ projectId: first, view: { tickets: view.tickets } })
  expect(await backend.readAtOnce(crypto.randomUUID())).toBeUndefined()
})

it('liest ein verknüpftes Ticket allein, nur im eigenen Projekt, und nennt sonst nichts', async () => {
  const { backend, first, third, read, ticket, place } = setup()
  const { id } = (await backend.list(first)).rows[0]!
  const ask = (project: string, path: string) =>
    backend.inspect(project, id, new AbortController().signal, { ticket: path })
  expect(await ask(first, 'a.md')).toEqual({ ticket: { title: '01: A', text: 'Text' } })
  expect(ticket).toHaveBeenCalledExactlyOnceWith({ root: '/repo0', id: 'pr', path: 'a.md' })
  expect(await ask(third, 'a.md')).toBeUndefined()
  expect(ticket).toHaveBeenCalledOnce()
  expect(await ask(first, 'fremd.md')).toBeUndefined()
  ticket.mockResolvedValueOnce({ reason: 'busy' })
  expect(await ask(first, 'a.md')).toEqual({ ticket: { reason: 'unavailable' } })
  expect(read).not.toHaveBeenCalled()
  expect(place).not.toHaveBeenCalled()
})

it('liest beim Öffnen einmal voll, auch wenn das Handy Einzelheiten und Sessions getrennt holt', async () => {
  const { backend, first, read, place } = setup()
  const { id } = (await backend.list(first)).rows[0]!
  const ask = (part: 'details' | 'sessions') => backend.inspect(first, id, new AbortController().signal, part)
  const [details, sessions] = await Promise.all([ask('details'), ask('sessions')])
  expect(details).not.toHaveProperty('sessions')
  expect(sessions).not.toHaveProperty('details')
  await ask('details')
  expect(read).toHaveBeenCalledOnce()
  expect(place).toHaveBeenCalledOnce()
})

it('fasst Arbeitskopien unabhängig von der Lesereihenfolge zusammen und wechselt erst beim nächsten Aufruf', async () => {
  const { backend, first, copy, third, pages, read } = setup()
  const b = await backend.list(copy)
  const a = await backend.list(first)
  const c = await backend.list(third)
  const joined = backend.combine([
    { project: first, value: a },
    { project: copy, value: b },
    { project: third, value: c }
  ])
  expect(joined.projects.map((p) => p.name)).toEqual(['Projekt 0', 'Projekt 2'])
  const id = a.rows[0]!.id
  expect(b.rows[0]!.id).toBe(id)
  expect(joined.rows.map((row) => row.id)).toEqual([id, c.rows[0]!.id])
  expect(backend.project(id)).toBe(first)
  pages.shift()
  expect(await backend.inspect(first, id, new AbortController().signal)).toBeUndefined()
  expect(read).not.toHaveBeenCalled()
  expect(backend.project(id)).toBe(copy)
  expect(await backend.inspect(copy, id, new AbortController().signal)).toHaveProperty('details.row.id', id)
  expect(read).toHaveBeenCalledExactlyOnceWith({ root: '/repo1', id: 'pr', signal: expect.any(AbortSignal) })
})

it('gibt bekannte Kennungen nach einer Sperre und beim Schließen während des Lesens nicht mehr heraus', async () => {
  const { backend, first, blocked, pages, read, list, place } = setup()
  const { id } = (await backend.list(first)).rows[0]!
  blocked.add('/repo0')
  expect(await backend.list(first)).toEqual({ rows: [], branches: [], projects: [] })
  expect(list).toHaveBeenCalledOnce()
  expect(await backend.inspect(first, id, new AbortController().signal)).toBeUndefined()
  expect(read).not.toHaveBeenCalled()
  expect(place).not.toHaveBeenCalled()
  blocked.clear()
  read.mockImplementationOnce(async () => {
    pages.shift()
    return { value: { glance, view } }
  })
  expect(await backend.inspect(first, id, new AbortController().signal)).toBeUndefined()
  expect(backend.project(id)).toBeUndefined()
})

it('fasst auch leere Projektlisten anhand des Repositories zusammen', async () => {
  const { backend, first, copy, list } = setup()
  list.mockResolvedValue({ value: { project: 'same', items: [], syncedAt: null } })
  expect(
    backend.combine([
      { project: first, value: await backend.list(first) },
      { project: copy, value: await backend.list(copy) }
    ])
  ).toEqual({ rows: [], branches: [], projects: [{ name: 'Projekt 0' }] })
})

it('beendet bei Entzug nur die eigene Ansicht und den Abruf erst nach dem letzten Leser', async () => {
  const { backend, first, read, local } = setup()
  const { id } = (await backend.list(first)).rows[0]!
  const one = new AbortController()
  const two = new AbortController()
  const waiting = deferred<void>()
  read.mockImplementationOnce(async () => {
    await waiting.promise
    return { reason: 'busy' }
  })
  const a = backend.inspect(first, id, one.signal)
  const b = backend.inspect(first, id, two.signal)
  await expect.poll(() => local.mock.calls.length).toBe(2)
  expect(read).toHaveBeenCalledOnce()
  const { signal } = read.mock.calls[0]![0]
  one.abort()
  expect(await a).toBeUndefined()
  expect(signal.aborted).toBe(false)
  two.abort()
  expect(await b).toBeUndefined()
  expect(signal.aborted).toBe(true)
  waiting.resolve()
  expect(await backend.inspect(first, id, new AbortController().signal)).toHaveProperty('details.row.id', id)
  expect(read).toHaveBeenCalledTimes(2)
})

it('nennt Erledigtes seitenweise und je Projekt einmal; lesen lässt es sich danach wie ein offener', async () => {
  const { backend, first, copy, third, list, past, blocked } = setup()
  const page = await backend.list(first, { past: 0 })
  expect(page).toMatchObject({ rows: [{ done: 'merged' }], projects: [{ name: 'Projekt 0', next: 30 }] })
  expect((await backend.list(first, { past: 30 })).projects).toEqual([{ name: 'Projekt 0' }])
  expect(past.mock.calls).toEqual([[{ root: '/repo0', from: 0 }], [{ root: '/repo0', from: 30 }]])
  expect(list).not.toHaveBeenCalled()
  const joined = backend.combine([
    { project: first, value: page },
    { project: copy, value: await backend.list(copy, { past: 0 }) },
    { project: third, value: await backend.list(third, { past: 0 }) }
  ])
  expect(joined.projects.map(({ name }) => name)).toEqual(['Projekt 0', 'Projekt 2'])
  const { id } = page.rows[0]!
  expect(await backend.inspect(first, id, new AbortController().signal)).toHaveProperty('details.row.id', id)
  blocked.add('/repo0')
  expect((await backend.list(first, { past: 0 })).rows).toEqual([])
})

it('fragt für die Sessions nicht nach den Einzelheiten von GitHub und umgekehrt', async () => {
  const { backend, first, read, place } = setup()
  const { id } = (await backend.list(first)).rows[0]!
  const { signal } = new AbortController()
  expect(Object.keys((await backend.inspect(first, id, signal, 'sessions'))!)).toEqual(['sessions'])
  expect(read).not.toHaveBeenCalled()
  place.mockClear()
  expect(Object.keys((await backend.inspect(first, id, signal, 'details'))!)).toEqual(['details'])
  expect(place).not.toHaveBeenCalled()
})
