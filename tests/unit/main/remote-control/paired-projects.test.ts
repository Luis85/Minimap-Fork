/** Vom gekoppelten Handy durch das echte Tor bis zu den Fähigkeiten der Erweiterung (agenten-zugriff/53). */
import { noContent, noPast } from '@tests/fakes/pull-views'
import { noCredentials } from '@tests/fakes/no-credentials'
import { expect, it, vi } from 'vitest'
import * as v from 'valibot'
import type { PullViews } from '@src/main/device-sessions/sources'
import type { PrGlance, PrView } from '@src/shared/pull-request-view'
import { remoteProjects } from '@src/shared/remote'
import { remotePullList, remotePullAnswer, remotePullSessions } from '@src/shared/remote/pulls'
import { pairedDevice } from '../adapters/remote-control/paired-device'
import { shared, root, inTerminal } from './computer'

function glance(path: string): PrGlance {
  return {
    id: 'lokal',
    title: path === root ? 'Bestellung' : 'Versand',
    stage: null,
    draft: false,
    review: false,
    blocked: false,
    blockers: []
  }
}

const view: PrView = {
  author: 'Kim',
  description: 'Status',
  assignees: [],
  branch: 'thema',
  base: 'main',
  checks: [{ name: 'Linux', state: 'passed' }],
  tickets: { items: [{ name: 'Versand vorbereiten', state: 'Prüfung' }], total: 1 }
}

it('nennt ohne Zusatzrechte nur offene Projekte, ihre Pull Requests, Checks, Tickets und Sessions', async () => {
  const list = vi.fn<PullViews['list']>(async ({ root }) => ({
    value: { project: root, items: [glance(root)], syncedAt: null }
  }))
  const read = vi.fn<PullViews['read']>(async ({ root }) => ({ value: { glance: glance(root), view } }))
  const { chat, sources, windows, other, shares, deviceGate } = await shared({
    sources: {
      pulls: () => ({ list, read, past: noPast, content: noContent, refresh: async () => ({ value: {} }) }),
      pullSessions: () => ({
        place: async ({ root }) => ({ value: { worktree: root, branch: 'thema', sessions: [] } }),
        places: async () => ({ value: [] }),
        known: async () => ({ value: [] }),
        link: async () => ({ value: true }),
        unlink: async () => ({ value: true })
      })
    }
  })
  sources.list.environmentList = async (path) => ({
    revision: 1,
    sessions: [inTerminal(path === root ? 'eins' : 'zwei', { cwd: path })]
  })
  const cleanups: (() => unknown)[] = [() => shares.dispose()]
  try {
    const { call, devices, token } = await pairedDevice(chat, cleanups)
    expect(devices.recognize(token)).toMatchObject({ start: false, control: false })
    const invoke = vi.fn<(name: string, input: unknown) => void>()
    const original = deviceGate.getMockImplementation()!
    deviceGate.mockImplementation((key, targets) => {
      const connection = original(key, targets)
      return {
        ...connection,
        call: (name, input, options) => {
          invoke(name, input)
          return connection.call(name, input, options)
        }
      }
    })
    async function get(path: string) {
      const { status, data } = await call(path)
      expect(status, path).toBe(200)
      expect(data).not.toMatch(/\/root|\/other|lokal/)
      return JSON.parse(data) as unknown
    }
    const projects = await get('/projects')
    expect(projects).toEqual([
      { id: expect.any(String), name: 'A' },
      { id: expect.any(String), name: 'A' }
    ])
    const ids = v.parse(remoteProjects, projects).map(({ id }) => id)
    expect(new Set(ids).size).toBe(2)
    invoke.mockClear()
    const { rows } = v.parse(remotePullList, await get('/pulls'))
    expect(rows.map((row) => row.title).sort()).toEqual(['Bestellung', 'Versand'])
    expect(invoke.mock.calls.map(([name]) => name)).toEqual([
      'remote.projects',
      'pull-requests.list',
      'pull-requests.list'
    ])
    expect(invoke.mock.calls.slice(1).map(([, input]) => input)).toEqual(ids.map((project) => ({ project })))
    const id = rows.find((row) => row.title === 'Versand')!.id
    const details = v.parse(remotePullAnswer, await get('/pull/' + id))
    expect(details).toMatchObject({ row: { id }, view: { checks: view.checks, tickets: view.tickets } })
    const sessions = v.parse(remotePullSessions, await get('/pull-sessions/' + id))
    expect(sessions).toEqual({ sessions: [expect.any(String)], worktree: true })
    expect(invoke.mock.calls.slice(3).map(([name]) => name)).toEqual(['pull-requests.inspect', 'pull-requests.inspect'])
    windows.splice(windows.indexOf(other), 1)
    expect(await get('/projects')).toHaveLength(1)
    expect(v.parse(remotePullList, await get('/pulls')).rows.map((row) => row.title)).toEqual(['Bestellung'])
    expect((await call('/pull/' + id)).status).toBe(404)
    expect((await call('/pull-sessions/' + id)).status).toBe(404)
  } finally {
    for (const cleanup of cleanups.reverse()) await cleanup()
  }
})

it('unterscheidet leere Listen von einem Fehler oder einer Ablehnung am Tor', async () => {
  const { chat, shares, deviceGate } = await shared({
    sources: {
      pulls: () => ({
        list: async ({ root }) => ({ value: { project: root, items: [], syncedAt: null } }),
        read: async () => ({ reason: 'missing' }),
        past: noPast,
        content: noContent,
        refresh: async () => ({ value: {} })
      })
    }
  })
  const cleanups: (() => unknown)[] = [() => shares.dispose()]
  try {
    const { call } = await pairedDevice(chat, cleanups)
    const original = deviceGate.getMockImplementation()!
    let failed = ''
    deviceGate.mockImplementation((key, targets) => {
      const connection = original(key, targets)
      return {
        ...connection,
        async call(name, input, options) {
          if (failed === name) return { reason: 'operation-failed' }
          return connection.call(name, input, options)
        }
      }
    })
    expect(await call('/sessions')).toEqual({ status: 200, data: '[]' })
    for (const [operation, path] of [
      ['sessions.list', '/sessions'],
      ['remote.projects', '/projects'],
      ['remote.projects', '/pulls'],
      ['pull-requests.list', '/pulls']
    ] as const) {
      failed = operation
      expect(await call(path), operation).toEqual({ status: 503, data: '' })
    }
  } finally {
    for (const cleanup of cleanups.reverse()) await cleanup()
  }
})

it.each(['geschlossen', 'gesperrt'])(
  'behält die übrigen Pull Requests, wenn ein Projekt nach der Projektliste %s wird',
  async (change) => {
    let blocked = false
    const list = vi.fn<PullViews['list']>(async ({ root }) => ({
      value: { project: root, items: [glance(root)], syncedAt: null }
    }))
    const { chat, shares, windows, other, deviceGate } = await shared({
      sources: {
        dataFolder: { ...noCredentials, closed: async (path) => blocked && path === '/other' },
        pulls: () => ({ list, read: vi.fn(), past: noPast, content: noContent, refresh: async () => ({ value: {} }) })
      }
    })
    const cleanups: (() => unknown)[] = [() => shares.dispose()]
    try {
      const { call } = await pairedDevice(chat, cleanups)
      const original = deviceGate.getMockImplementation()!
      deviceGate.mockImplementation((key, targets) => {
        const connection = original(key, targets)
        return {
          ...connection,
          async call(name, input, options) {
            const result = await connection.call(name, input, options)
            if (name === 'remote.projects') {
              if (change === 'geschlossen') windows.splice(windows.indexOf(other), 1)
              else blocked = true
            }
            return result
          }
        }
      })
      const { status, data } = await call('/pulls')
      expect(status).toBe(200)
      const result = v.parse(remotePullList, JSON.parse(data))
      expect(result.projects).toEqual([{ name: 'A' }, { name: 'A', problem: 'unavailable' }])
      expect(result.rows.map((row) => row.title)).toEqual(['Bestellung'])
      expect(list).toHaveBeenCalledExactlyOnceWith({ root })
      expect(data).not.toMatch(/\/root|\/other|lokal/)
    } finally {
      for (const cleanup of cleanups.reverse()) await cleanup()
    }
  }
)

it('ordnet Pull Requests nur mit dem Recht zu steuern, über das Tor und nur in ihrem Projekt (remote-control/318)', async () => {
  const items = [glance(root), { ...glance(root), id: 'zweiter', title: 'Rechnung' }]
  const { chat, shares, windows } = await shared({
    sources: {
      pulls: () => ({
        list: async () => ({ value: { project: 'shop', items, syncedAt: null } }),
        read: async () => ({ reason: 'missing' }),
        past: noPast,
        content: noContent,
        refresh: async () => ({ value: {} })
      })
    }
  })
  const cleanups: (() => unknown)[] = [() => shares.dispose()]
  try {
    const { call, grant } = await pairedDevice(chat, cleanups)
    const rows = async () => v.parse(remotePullList, JSON.parse((await call('/pulls')).data)).rows
    const [first, second] = await rows()
    const order = { pull: second!.id, spot: { how: 'into', at: first!.id }, seen: [first!.id, second!.id] }
    expect((await call('/arrange', order)).status).toBe(403)
    await grant({ control: true })
    expect((await call('/arrange', { ...order, path: '/privat' })).status).toBe(400)
    expect(await call('/arrange', order)).toEqual({ status: 200, data: '{}' })
    expect(await call('/arrange', { ...order, pull: first!.id, spot: { how: 'into', at: second!.id } })).toEqual({
      status: 200,
      data: '{"reason":"within"}'
    })
    expect(await call('/arrange', { pull: second!.id, spot: { how: 'back' } })).toEqual({ status: 200, data: '{}' })
    windows.splice(0)
    expect(await call('/arrange', order)).toEqual({ status: 200, data: '{"reason":"gone"}' })
  } finally {
    for (const cleanup of cleanups.reverse()) await cleanup()
  }
})
