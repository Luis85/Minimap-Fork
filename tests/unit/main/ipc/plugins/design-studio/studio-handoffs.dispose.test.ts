/** „Übernehmen“ zählt beim Abschalten schon während der Prüfung des Designsystems. */
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, it, vi } from 'vitest'
import { jsonStudio } from '@src/main/adapters/app-data/studio-profile'
import { routeStudioHandoffs } from '@src/main/ipc/plugins/design-studio/studio-handoffs'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import { createHandoffsPending } from '@src/main/studio'
import { absolutePath } from '@src/shared/brands'
import { studioHandoffs } from '@src/shared/contract/studio-handoffs'
import { handoffPath } from '@src/shared/studio/handoff'
import { prototypeText } from '@src/shared/studio/prototype-file'
import { memoryAppData } from '@tests/fakes/app-data'
import { fakePage } from '@tests/fakes/connection'
import { fakeFileWatcher } from '@tests/fakes/file-watcher'
import { memoryFiles } from '@tests/fakes/memory-files'
import { deferred } from '@tests/support/deferred'
import { routeHarness } from '@tests/support/route-harness'
import { session } from '@tests/unit/builders'

const env = absolutePath('/projekt')
const target = session({ cwd: env })
const prototype = 'pr-01m9fh5nt0garhjtdh'
const id = 'ho-01m9k10000000000aa'
const system = 'ds-01m9ka00000000000a'
const design = `.minimap/studio/design-systems/${system}/DESIGN.md`

async function setup() {
  const fixtures = join(__dirname, '../../../../../../fixtures/design-systems/valid')
  const files = memoryFiles({
    [design]: await readFile(join(fixtures, design)),
    [`.minimap/studio/prototypes/${prototype}.json`]: prototypeText({
      id: prototype,
      name: 'Kundenliste',
      createdAt: '2026-12-18T09:00:00Z',
      source: { kind: 'file', path: 'liste.html' },
      designSystem: { id: system, guidanceHash: null }
    })!
  })
  const reading = deferred<void>()
  const resume = deferred<void>()
  const read = files.readText
  files.readText = async (folder, entry, options) => {
    if (entry === design) {
      reading.resolve()
      await resume.promise
    }
    return read(folder, entry, options)
  }
  const studioProfile = jsonStudio(memoryAppData().appData)
  const handoffs = createHandoffsPending()
  const environmentSessions = vi.fn(async () => [target])
  const page = fakePage(1)
  let routes!: ReturnType<typeof routeStudioHandoffs>
  const router = routeHarness((app) => {
    routes = routeStudioHandoffs(app, {
      files,
      watcher: fakeFileWatcher(),
      scopeOf: createConnectionScopes(vi.fn()).scopeOf,
      studioProfile,
      registry: { environmentOf: () => ({ path: env, name: 'Projekt' }) },
      sessions: {
        environmentSessions,
        listedNow: async () => ({ status: 'running' }),
        listedAfresh: async () => ({ status: 'running' }),
        lastTurnInterrupted: async () => false
      },
      terminals: {
        terminalForInput: () => undefined,
        isChanging: () => false,
        beginPrompt: () => false,
        endPrompt: () => {}
      },
      handoffs,
      platform: 'posix',
      log: { error: vi.fn() }
    })
  })
  const apply = () => router.call(studioHandoffs.apply, { id, prototype, session: target.id }, page)
  return { apply, reading, resume, routes, files, handoffs, environmentSessions, journal: studioProfile.journal }
}

it.each([true, false])('Übernehmen mit später Antwort des Designsystems, Abschalten = %s', async (stop) => {
  const { apply, reading, resume, routes, files, handoffs, environmentSessions, journal } = await setup()
  try {
    const sending = apply()
    expect(await Promise.race([reading.promise, sending])).toBeUndefined()
    const keys = handoffs.runningKeys()
    expect(keys).toHaveLength(1)
    expect(handoffs.running()).toBe(1)
    if (stop) routes.dispose()
    resume.resolve()
    const result = await sending
    if (stop) {
      expect(result).toEqual({ reason: 'failed' })
      expect(environmentSessions).not.toHaveBeenCalled()
      expect(handoffs.running()).toBe(0)
      expect(journal.of(env)).toEqual([])
    } else {
      expect(result).toEqual({ ok: true, state: 'waiting' })
      expect(handoffs.runningKeys()).toEqual(keys)
      expect(journal.of(env)).toMatchObject([{ id, state: 'waiting', apply: { designSystem: system } }])
    }
    expect(files.contents().has(handoffPath(id, ''))).toBe(!stop)
  } finally {
    routes.dispose()
  }
})
