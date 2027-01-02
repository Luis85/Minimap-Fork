import { studioReadGate } from '@tests/fakes/studio-reads'
import { jsonStudio } from '@src/main/adapters/app-data/studio-profile'
import { cp, mkdir, mkdtemp, realpath, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import { routeStudioHandoffs } from '@src/main/ipc/plugins/design-studio/studio-handoffs'
import type { AppData, AppFile } from '@src/main/ports/app-data'
import type { WindowConnection as Page } from '@src/main/ports/connection'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import { studioHandoffs } from '@src/shared/contract/studio-handoffs'
import type { HandoffsSnapshot } from '@src/shared/studio/handoff'
import { fakeFileWatcher } from '@tests/fakes/file-watcher'
import { fakePage } from '@tests/fakes/connection'
import { sid } from '@tests/fakes/session-id'
import { deferred } from '@tests/support/deferred'
import { routeHarness } from '@tests/support/route-harness'

const fixtures = join(__dirname, '../../../../../../fixtures/design-studio/studio')
const prototype = 'pr-01m9fh5nt0garhjtdh'
const note = 'an-01m9j6fccr5vx1ywcy'
const id = 'ho-01m9k10000000000aa'
const session = sid('kunde-1')

function memoryAppData(): AppData {
  const stored = new Map<AppFile, unknown>()
  return {
    removeHistoryVersion: vi.fn(),
    read: (file) => ({ ok: true, value: stored.get(file) as Record<string, unknown> | undefined }),
    setKey: () => ({ ok: true }),
    update: (file, change) => {
      const next = change(stored.get(file))
      if (next === undefined) return { ok: false, reason: 'unchanged' }
      stored.set(file, JSON.parse(JSON.stringify(next)))
      return { ok: true }
    }
  }
}

describe('Route der Aufträge', () => {
  let directory: string
  let env: AbsolutePath | undefined
  const page = fakePage(1)
  const watcher = fakeFileWatcher()
  const scopes = createConnectionScopes(vi.fn())
  let routes: { dispose(): void } | undefined

  function setUp(studioProfile = jsonStudio(memoryAppData()), files = environmentFiles) {
    return routeHarness<Page>((router) => {
      routes = routeStudioHandoffs(router, {
        files,
        watcher,
        scopeOf: scopes.scopeOf,
        studioProfile,
        ...studioReadGate({ files, watcher, studioProfile, scopeOf: scopes.scopeOf }),
        registry: { environmentOf: () => (env ? ({ path: env } as never) : null) },
        // Die Session läuft: Der Auftrag wartet, getippt wird nichts.
        sessions: {
          environmentSessions: async () => [{ id: session, cwd: env } as never],
          listedNow: async () => ({ status: 'running' }),
          listedAfresh: async () => ({ status: 'running' }),
          lastTurnInterrupted: async () => false
        },
        terminals: {
          terminalForInput: () => undefined,
          isChanging: () => false,
          beginPrompt: () => true,
          endPrompt: () => {}
        },
        platform: 'posix',
        log: { error: vi.fn() },
        now: () => new Date('2026-12-12T10:00:00Z'),
        pause: async () => {}
      })
    })
  }

  const snapshots = (): HandoffsSnapshot[] =>
    page.send.mock.calls
      .filter(([channel]) => channel === studioHandoffs.snapshot.channel)
      .map(([, value]) => value as HandoffsSnapshot)

  beforeEach(async () => {
    directory = await realpath(await mkdtemp(join(tmpdir(), 'minimap-handoffs-route-')))
    env = absolutePath(join(directory, 'projekt'))
    await mkdir(join(env, '.minimap/studio/notes'), { recursive: true })
    await mkdir(join(env, '.minimap/studio/prototypes'), { recursive: true })
    await cp(join(fixtures, `prototypes/${prototype}.json`), join(env, `.minimap/studio/prototypes/${prototype}.json`))
    await cp(join(fixtures, `notes/${note}.md`), join(env, `.minimap/studio/notes/${note}.md`))
    page.send.mockClear()
  })

  afterEach(async () => {
    routes?.dispose()
    await rm(directory, { recursive: true, force: true })
  })

  it('meldet beim ersten Zeigen erst den Stand mit gelesener Auftragsdatei', async () => {
    const studioProfile = jsonStudio(memoryAppData())
    const request = 'ho-01m9j8wh4r6m9wcn36'
    const path = '.minimap/studio/handoffs/' + request + '.md'
    await mkdir(join(env!, '.minimap/studio/handoffs'), { recursive: true })
    await cp(join(fixtures, 'handoffs', request + '.md'), join(env!, path))
    studioProfile.journal.put(env!, {
      id: request,
      prototype,
      session,
      notes: [note],
      state: 'sent',
      path,
      where: 'window',
      updatedAt: '2026-12-12T10:00:00.000Z'
    })
    const entered = deferred<void>()
    const release = deferred<void>()
    const route = setUp(studioProfile, {
      ...environmentFiles,
      async readText(...args) {
        entered.resolve()
        await release.promise
        return environmentFiles.readText(...args)
      }
    })
    await route.call(studioHandoffs.show, undefined, page)
    await entered.promise
    await route.call(studioHandoffs.show, undefined, page)
    release.resolve()
    await vi.waitFor(() => expect(snapshots()[0]?.files).toMatchObject([{ id: request, result: expect.anything() }]))
  })

  it('legt an, meldet „Wartet“ an das Fenster und hält zurück', async () => {
    const route = setUp()
    await route.call(studioHandoffs.show, undefined, page)
    await vi.waitFor(() => expect(snapshots().at(-1)?.handoffs).toEqual([]))
    const read = await environmentFiles.readText(env!, `.minimap/studio/notes/${note}.md` as never)
    const version = 'version' in read ? read.version : ''
    const items = [{ note, version, no: '01' }]
    const sent = await route.call(studioHandoffs.send, { id, prototype, session, instruction: 'Los.', items }, page)
    expect(sent).toEqual({ ok: true, state: 'waiting' })
    await vi.waitFor(() =>
      expect(snapshots().at(-1)?.handoffs).toMatchObject([{ id, state: 'waiting', notes: [note] }])
    )
    expect(await route.call(studioHandoffs.hold, { id }, page)).toEqual({ ok: true, state: 'held' })
    await vi.waitFor(() => expect(snapshots().at(-1)?.handoffs).toMatchObject([{ id, state: 'held' }]))
  })

  it('schließt das Fenster, endet auch der Wächter: Er hielte den Ordner sonst bis zum Ende der App fest', async () => {
    const route = setUp()
    await route.call(studioHandoffs.show, undefined, page)
    await route.call(studioHandoffs.show, undefined, page)
    const folder = join(env!, '.minimap/studio/handoffs')
    await vi.waitFor(() => expect(watcher.at(folder)).toBeDefined())
    scopes.endScopeOf(page)
    expect(watcher.at(folder)).toBeUndefined()
  })

  it('ohne Umgebung: no-environment', async () => {
    env = undefined
    const route = setUp()
    expect(await route.call(studioHandoffs.hold, { id }, page)).toEqual({ reason: 'no-environment' })
  })
})
