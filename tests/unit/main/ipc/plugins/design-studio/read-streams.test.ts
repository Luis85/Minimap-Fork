/** Ein externes Abo darf die Nachführung des Studio-Fensters nie auslösen (design-studio/30). */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { expect, it, onTestFinished, vi } from 'vitest'
import { createAccessRegister, createAgentApiGate } from '@src/main/agent-api'
import { jsonStudio } from '@src/main/adapters/app-data/studio-profile'
import { createStudioReads, studioStreams } from '@src/main/ipc/plugins/design-studio/read-streams'
import { holderOf } from '@src/shared/agent-api/caller'
import { studioStreamOperations } from '@src/shared/plugins/design-studio/operations'
import { memoryAppData } from '@tests/fakes/app-data'
import { recordingEvents } from '@tests/fakes/event-sink'
import { fakeFileWatcher } from '@tests/fakes/file-watcher'
import { sid } from '@tests/fakes/session-id'
import { dataFolderWorld, contentsOf } from '@tests/files/data-folder-world'
import { codex } from '@tests/support/agent-api-example'
import { deferred } from '@tests/support/deferred'
import { readStream, firstOf } from '@tests/support/stream-reader'

const prototype = 'pr-01m9fh5nt0garhjtdh'
const session = sid('auftrag')
const id = 'ho-01m9j8wh4r6m9wcn36'
const note = 'an-01m9j631vryj1tbam6'
const read = (path: string) => readFile(join(process.cwd(), 'fixtures/design-studio/studio', path), 'utf8')

async function setup(stored: Record<string, string>) {
  const world = await dataFolderWorld('inside', stored, { open: true })
  onTestFinished(world.dispose)
  const { files, environment } = world
  const caller = { ...codex, environment }
  const watcher = fakeFileWatcher()
  const reads = createStudioReads()
  onTestFinished(() => reads.dispose())
  const studioProfile = jsonStudio(memoryAppData().appData)
  const access = createAccessRegister({
    now: () => 1_000,
    timer: () => ({ dispose() {} }),
    events: recordingEvents(),
    platform: 'posix',
    preGranted: () => ({})
  })
  access.grant(holderOf(caller), environment, 'see')
  const handlers = studioStreams({
    files,
    watcher,
    reads,
    studioProfile,
    list: { environmentSessions: async () => [] },
    log: { error: vi.fn() }
  })
  const gate = createAgentApiGate({ operations: studioStreamOperations, handlers, access })
  const subscribe = (operation: string) => (signal: AbortSignal) =>
    gate.subscribe({ caller, operation, input: {}, signal })
  return { files, studioProfile, watcher, reads, environment, subscribe }
}

it('meldet einen neuen Clickdummy ohne den Prototyp umzuschreiben und endet beim Schließen der Umgebung', async () => {
  const path = '.minimap/studio/prototypes/' + prototype + '.json'
  const body = JSON.stringify({ ...JSON.parse(await read('prototypes/' + prototype + '.json')), source: null })
  const { studioProfile, watcher, reads, environment, subscribe } = await setup({ [path]: body })
  studioProfile.assignments.assign(environment, prototype, session)
  const stream = await readStream(subscribe('design-studio.prototypes'))
  onTestFinished(() => stream.stop())
  expect(await stream.next()).toMatchObject({
    snapshot: { prototypes: [{ id: prototype, source: null, session }], unset: [] }
  })
  const clickdummy = '.scratch/kunden/prototype/neu/clickdummy.html'
  await mkdir(dirname(join(environment, clickdummy)), { recursive: true })
  await writeFile(join(environment, clickdummy), '<p>Neu</p>')
  await reads.refresh(environment, 'prototypes')
  expect(await stream.next()).toMatchObject({
    change: { prototypes: [{ id: prototype, source: null }], unset: [{ path: clickdummy }] }
  })
  expect(await readFile(join(environment, path), 'utf8')).toBe(body)
  reads.end(environment)
  expect(await stream.next()).toEqual({ reason: 'environment-not-open' })
  expect(watcher.watches.filter((one) => !one.closed)).toEqual([])
})

it('wartet bei gleichzeitiger Aktualisierung auf die erste Auftragsdatei und ändert weder Journal noch Rückmeldung', async () => {
  const path = '.minimap/studio/handoffs/' + id + '.md'
  const { files, reads, studioProfile, watcher, environment, subscribe } = await setup({
    [path]: await read('handoffs/' + id + '.md'),
    ['.minimap/studio/notes/' + note + '.md']: await read('notes/' + note + '.md')
  })
  const { journal } = studioProfile
  journal.put(environment, {
    id,
    prototype,
    session,
    notes: [note],
    state: 'sent',
    path,
    where: 'window',
    updatedAt: '2026-12-12T10:00:00.000Z'
  })
  const before = await contentsOf(environment)
  const patch = vi.spyOn(journal, 'patch')
  const entered = deferred<void>()
  const release = deferred<void>()
  const guarded = files.guarded!
  files.guarded = (...args) => {
    const view = guarded(...args)
    return {
      ...view,
      async readText(...args) {
        entered.resolve()
        await release.promise
        return view.readText(...args)
      }
    }
  }
  const first = firstOf(subscribe('design-studio.handoffs'))
  await entered.promise
  const refresh = reads.refresh(environment, 'handoffs')
  release.resolve()
  await refresh
  expect(await first).toMatchObject({
    snapshot: { handoffs: [{ id }], files: [{ result: expect.anything() }] }
  })
  expect(patch).not.toHaveBeenCalled()
  expect(await contentsOf(environment)).toEqual(before)
  expect(watcher.watches.filter((one) => !one.closed)).toEqual([])
})

it('teilt die Beobachtung einer Sicht und wartet beim Schreiben nicht auf langsame externe Leser', async () => {
  const path = '.minimap/studio/prototypes/' + prototype + '.json'
  const body = await read('prototypes/' + prototype + '.json')
  const { files, reads, watcher, environment, subscribe } = await setup({ [path]: body })
  const entered = deferred<void>()
  const release = deferred<void>()
  const guarded = files.guarded!
  let count = 0
  files.guarded = (...args) => {
    const view = guarded(...args)
    return {
      ...view,
      async readText(...args) {
        if (++count > 1) {
          entered.resolve()
          await release.promise
        }
        return view.readText(...args)
      }
    }
  }
  const open = subscribe('design-studio.prototypes')
  const first = await readStream(open)
  onTestFinished(() => first.stop())
  expect(await first.next()).toHaveProperty('snapshot')
  const second = await readStream(open)
  onTestFinished(() => second.stop())
  expect(await second.next()).toEqual(first.elements[0])
  expect(count).toBe(1)
  expect(watcher.watches).toHaveLength(2)
  await first.stop()
  expect(watcher.watches.every((w) => !w.closed)).toBe(true)
  await writeFile(join(environment, path), body.replace('Kundenliste', 'Neu'))
  let done = false
  const refresh = reads.refresh(environment, 'prototypes').then(() => {
    done = true
  })
  await entered.promise
  const finishedBeforeRead = done
  release.resolve()
  await refresh
  expect(finishedBeforeRead).toBe(true)
  expect(await second.next()).toMatchObject({ change: { prototypes: [{ name: 'Neu' }] } })
  await second.stop()
  expect(watcher.watches.every((w) => w.closed)).toBe(true)
})
