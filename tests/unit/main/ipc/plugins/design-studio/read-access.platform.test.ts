/** Alle Lesewege des Studios am selben Tor, mit und ohne Sperre des Datenordners (design-studio/30). */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it, onTestFinished, vi } from 'vitest'
import { createAccessRegister, createAgentApiGate } from '@src/main/agent-api'
import { jsonStudio } from '@src/main/adapters/app-data/studio-profile'
import { createStudioReads, studioStreams } from '@src/main/ipc/plugins/design-studio/read-streams'
import { studioHandlers } from '@src/main/ipc/plugins/design-studio/read-once'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import { agentView } from '@src/main/ports/data-folder'
import { holderOf } from '@src/shared/agent-api/caller'
import { isStream } from '@src/shared/agent-api/define-operation'
import { studioOperations } from '@src/shared/plugins/design-studio/operations'
import { memoryAppData } from '@tests/fakes/app-data'
import { recordingEvents } from '@tests/fakes/event-sink'
import { fakeFileWatcher } from '@tests/fakes/file-watcher'
import { sid } from '@tests/fakes/session-id'
import { testStudioCalls } from '@tests/fakes/studio-calls'
import { dataFolderWorld, SECRET_TEXT, contentsOf, type DataFolderWorld } from '@tests/files/data-folder-world'
import { codex, ownAgent } from '@tests/support/agent-api-example'
import { firstOf } from '@tests/support/stream-reader'

const id = 'pr-01m9fht620fjwa6c2v'
const session = sid('auftrag')
const note = 'an-01m9j631vryj1tbam6.md'
const read = (path: string) => readFileSync(join(process.cwd(), 'fixtures/design-studio/studio', path), 'utf8')
const stored = {
  ['.minimap/studio/prototypes/' + id + '.json']: read('prototypes/' + id + '.json').replace(
    '/kunden',
    '/' + SECRET_TEXT
  ),
  ['.minimap/studio/notes/' + note]: read('notes/' + note).replace('„+ Neu“', SECRET_TEXT + ' token=probe')
}

function setup(world: DataFolderWorld) {
  const files = agentView(world.files)
  const watcher = fakeFileWatcher()
  const log = { error: vi.fn() }
  const reads = createStudioReads()
  const scopes = createConnectionScopes(log.error)
  const studioProfile = jsonStudio(memoryAppData().appData)
  studioProfile.assignments.assign(world.environment, id, session)
  const sessionsOf = async () => []
  const streams = studioStreams({
    files,
    watcher,
    log,
    studioProfile,
    list: { environmentSessions: sessionsOf },
    reads
  })
  const calls = testStudioCalls({ files, studioProfile, scopeOf: scopes.scopeOf, sessionsOf })
  const access = createAccessRegister({
    now: () => 1_000,
    timer: () => ({ dispose() {} }),
    events: recordingEvents(),
    platform: 'posix',
    preGranted: () => ({})
  })
  const gate = createAgentApiGate({ operations: studioOperations, handlers: studioHandlers(streams, calls), access })
  onTestFinished(() => {
    reads.dispose()
    scopes.dispose()
  })
  return { access, gate, watcher }
}

function example(operation: string) {
  if (operation === 'design-studio.resolve-source') return { id }
  if (operation === 'design-studio.dev-target') return { session }
  return {}
}

function checkVisible(reply: unknown, operation: string, open: boolean) {
  const printed = JSON.stringify(reply)
  expect(printed, operation).not.toContain('token=probe')
  if (open && !operation.endsWith('handoffs')) expect(printed, operation).toContain(SECRET_TEXT)
  if (!open) expect(printed, operation).not.toContain(SECRET_TEXT)
}

it.each([codex, ownAgent])(
  'prüft Stufe, Datenordner und Ende der Beobachtung bei $kind',
  async (identity) => {
    for (const open of [false, true]) {
      const world = await dataFolderWorld('inside', stored, { open })
      onTestFinished(world.dispose)
      const { environment } = world
      const caller = { ...identity, environment }
      const { access, gate, watcher } = setup(world)
      const before = await contentsOf(world.root)
      for (const op of studioOperations) {
        const operation = op.id
        const request = { operation, input: example(operation), caller }
        const run = () =>
          isStream(op) ? firstOf((signal) => gate.subscribe({ ...request, signal })) : gate.answer(request)
        access.grant(holderOf(caller), environment, 'view')
        if (op.access === 'view') {
          expect(await run(), operation).toMatchObject({ reason: 'no-window' })
          continue
        }
        expect(await run(), operation).toMatchObject({ reason: 'access-pending' })
        access.grant(holderOf(caller), environment, 'see')
        checkVisible(await run(), operation, open)
      }
      expect(await contentsOf(world.root)).toEqual(before)
      expect(watcher.watches.filter((one) => !one.closed)).toEqual([])
    }
  },
  30000
)
