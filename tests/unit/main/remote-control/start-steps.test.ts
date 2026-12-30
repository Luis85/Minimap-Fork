/** Ein Start vom Handy nennt seine Schritte und endet immer (remote-control/296). */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { GRACE_MS, startWatch, STEP_LIMIT_MS } from '@src/main/device-sessions/start-watch'
import { absolutePath } from '@src/shared/brands'
import type { RemoteStart } from '@src/shared/remote'
import { startProgress, type StartProgress } from '@src/shared/remote/start-steps'
import { fakeNativeFolders } from '@tests/fakes/native-folders'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { deferred } from '@tests/support/deferred'
import { pairedDevice } from '../adapters/remote-control/paired-device'
import { root, shared, startable } from './computer'

const tree = absolutePath('/root/.claude/worktrees/minimap-geheim')
afterEach(() => void vi.useRealTimers())

async function computer() {
  const provider = fakeNativeProvider('wait')
  provider.capabilities = async () => ({ value: startable })
  const folders = fakeNativeFolders()
  folders.list = async () => ({ value: [root, tree].map((path) => ({ path, key: path, busy: false })) })
  folders.claim = async (_root, key) => ({
    value: { path: key === tree ? tree : root, key: key ?? root, dispose() {} }
  })
  const parts = await shared({ provider, folders })
  const project = (await parts.chat.starts.projects())[0]!.id
  const order = (folder: RemoteStart['folder'] = 'worktree'): RemoteStart => ({
    project,
    request: crypto.randomUUID(),
    profile: 'ask-first',
    provider: 'fake',
    model: 'm',
    effort: null,
    folder,
    prompt: 'Baue den Export'
  })
  const seen: StartProgress[] = []
  const begin = (folder?: RemoteStart['folder']) =>
    parts.chat.starts.start(
      order(folder),
      () => true,
      (progress) => seen.push(progress)
    )
  return { ...parts, order, begin, seen }
}

describe('Schritte', () => {
  it('nennt sie der Reihe nach; das Vorbereiten nur, wenn es etwas vorzubereiten gibt', async () => {
    const { begin, seen, sources } = await computer()
    sources.start.worktrees.create = async (_root, { preparing }) => {
      preparing?.()
      return { path: tree, branch: 'minimap/geheim' }
    }
    expect(await begin()).toHaveProperty('row')
    expect(seen.map(({ running }) => running)).toEqual(['checking', 'folder', 'preparing', 'agent'])
    expect(seen[0]!.steps).toEqual(['checking', 'folder', 'agent'])
    expect(seen.at(-1)!.steps).toEqual(['checking', 'folder', 'preparing', 'agent'])
    seen.length = 0
    expect(await begin('main')).toHaveProperty('row')
    expect(seen.map(({ running }) => running)).toEqual(['checking', 'agent'])
  })

  it('erreichen das Handy nur als feste Wörter, ohne Pfad und Branch', async ({ onTestFinished }) => {
    const { chat, order, sources } = await computer()
    const setup = deferred<void>()
    sources.start.worktrees.create = async (_root, { preparing }) => {
      preparing?.()
      await setup.promise
      return { reason: 'setup', branch: 'minimap/geheim' }
    }
    const cleanups: (() => unknown)[] = []
    onTestFinished(async () => {
      setup.resolve()
      for (const clean of cleanups.reverse()) await clean()
    })
    const { call } = await pairedDevice(chat, cleanups, { start: true })
    const wanted = order()
    let reply = await call('/start', wanted)
    const { request } = wanted
    while (JSON.parse(reply.data).running !== 'preparing') {
      expect(reply.status).toBe(202)
      reply = await call('/outcome', { request, seen: JSON.parse(reply.data).running })
    }
    const progress = JSON.parse(reply.data)
    expect(progress).toEqual({ steps: ['checking', 'folder', 'preparing', 'agent'], running: 'preparing' })
    expect(startProgress.entries.running.options).toContain(progress.running)
    const end = call('/outcome', { request, seen: 'preparing' })
    setup.resolve()
    expect(JSON.parse((await end).data)).toEqual({ reason: 'setup', step: 'preparing', worktree: 'minimap/geheim' })
  })
})

describe('Ein Schritt, der nicht antwortet', () => {
  it('endet nach fester Zeit mit seinem Grund, auch wenn Git nie antwortet', async () => {
    const { begin, sources, seen } = await computer()
    let signal: AbortSignal | undefined
    sources.start.worktrees.create = (_root, input) => {
      signal = input.signal
      return new Promise(() => {})
    }
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    const done = vi.fn<(result: unknown) => void>()
    const started = begin().then(done)
    await vi.waitFor(() => expect(seen.at(-1)?.running).toBe('folder'))
    await vi.advanceTimersByTimeAsync(STEP_LIMIT_MS.folder - 1_000)
    expect(signal?.aborted).toBe(false)
    expect(done).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1_000 + GRACE_MS)
    await started
    expect(signal?.aborted).toBe(true)
    expect(done).toHaveBeenCalledExactlyOnceWith({ reason: 'slow' })
  })

  it('nennt nach dem Abbruch noch, was liegen blieb', async () => {
    const { begin, sources, seen } = await computer()
    sources.start.worktrees.create = (_root, { signal }) =>
      new Promise((resolve) => {
        signal?.addEventListener('abort', () => resolve({ reason: 'setup', branch: 'minimap/halb' }))
      })
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    const started = begin()
    await vi.waitFor(() => expect(seen.at(-1)?.running).toBe('folder'))
    await vi.advanceTimersByTimeAsync(STEP_LIMIT_MS.folder)
    expect(await started).toEqual({ reason: 'slow', worktree: 'minimap/halb' })
  })

  it('zählt die Zeit je Schritt, nicht für den ganzen Start', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    const watch = startWatch(['checking'])
    watch.enter('checking')
    await vi.advanceTimersByTimeAsync(STEP_LIMIT_MS.checking - 1)
    watch.enter('agent')
    await vi.advanceTimersByTimeAsync(STEP_LIMIT_MS.agent - 1)
    expect(watch.signal.aborted).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    expect(watch.signal.aborted).toBe(true)
  })
})

describe('Abbrechen', () => {
  it('beendet den Start mit eigenem Grund und lässt das Vorbereiten nicht weiterlaufen', async ({ onTestFinished }) => {
    const { chat, order, sources } = await computer()
    let signal: AbortSignal | undefined
    sources.start.worktrees.create = (_root, input) => {
      signal = input.signal
      input.preparing?.()
      return new Promise((resolve) => {
        signal?.addEventListener('abort', () => resolve({ reason: 'setup', branch: 'minimap/halb' }))
      })
    }
    const cleanups: (() => unknown)[] = []
    onTestFinished(async () => {
      for (const clean of cleanups.reverse()) await clean()
    })
    const { call } = await pairedDevice(chat, cleanups, { start: true })
    const wanted = order()
    const { request } = wanted
    await call('/start', wanted)
    await vi.waitFor(() => expect(signal).toBeDefined())
    expect((await call('/outcome', { request: crypto.randomUUID(), cancel: true })).status).toBe(404)
    expect(signal?.aborted).toBe(false)
    const ended = await call('/outcome', { request, cancel: true })
    expect(signal?.aborted).toBe(true)
    expect(JSON.parse(ended.data)).toMatchObject({ reason: 'cancelled', step: 'preparing' })
    // Derselbe Auftrag beginnt danach nicht doch noch.
    expect(JSON.parse((await call('/start', wanted)).data)).toMatchObject({ reason: 'cancelled' })
  })

  it('merkt den fertigen Arbeitsordner für den nächsten Versuch vor und schickt dem Agenten nichts', async () => {
    const { chat, order, sources, sessions } = await computer()
    const stop = new AbortController()
    const leave = vi.fn(async () => {})
    Object.assign(sources.start.worktrees, {
      leave,
      create: async () => {
        stop.abort()
        return { path: tree, branch: 'minimap/geheim' }
      }
    })
    const before = sessions.overview.list(root).sessions.length
    const result = await chat.starts.start(
      order(),
      () => true,
      () => {},
      stop.signal
    )
    expect(result).toEqual({ reason: 'cancelled', worktree: 'minimap/geheim' })
    expect(leave).toHaveBeenCalledExactlyOnceWith(root, { path: tree, branch: 'minimap/geheim' }, undefined)
    expect(sessions.overview.list(root).sessions).toHaveLength(before)
  })

  it('kommt zu spät, sobald der Auftrag beim Agenten ist: Der Chat geht auf', async () => {
    const { chat, order } = await computer()
    const stop = new AbortController()
    const started = await chat.starts.start(
      order('main'),
      () => true,
      () => {},
      stop.signal
    )
    stop.abort()
    expect(started).toHaveProperty('row')
  })
})
