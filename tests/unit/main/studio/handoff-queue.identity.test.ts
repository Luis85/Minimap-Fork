import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, it, vi } from 'vitest'
import { createHandoffJournal } from '@src/main/adapters/app-data/handoff-journal'
import { createHandoffQueue } from '@src/main/studio'
import { absolutePath, entryPath } from '@src/shared/brands'
import type { ListedNow } from '@src/shared/sessions/listed-activity'
import { memoryAppData } from '@tests/fakes/app-data'
import { memoryFiles } from '@tests/fakes/memory-files'
import { sid } from '@tests/fakes/session-id'
import { deferred } from '@tests/support/deferred'
import { documentWords } from '@tests/support/studio-document'

it('der erste Zustellversuch zählt beim Anlegen und Warten als ein einziger Auftrag', async () => {
  const fixtures = join(__dirname, '../../../../fixtures/design-studio/studio')
  const env = absolutePath('/projekt')
  const session = sid('3f2a9c1e-1b2c-4d5e-8f90-1234567890ab')
  const id = 'ho-01m9k10000000000aa'
  const prototype = 'pr-01m9fh5nt0garhjtdh'
  const note = 'an-01m9j631vryj1tbam6'
  const path = entryPath('.minimap/studio/notes', `${note}.md`)
  const files = memoryFiles({
    [`.minimap/studio/prototypes/${prototype}.json`]: await readFile(join(fixtures, `prototypes/${prototype}.json`)),
    [path]: await readFile(join(fixtures, `notes/${note}.md`))
  })
  const read = await files.readText(env, path)
  if ('reason' in read) throw new Error(read.reason)
  const items = [{ note, no: '01', version: read.version }]
  const checking = deferred<void>()
  const listed = deferred<ListedNow>()
  const queue = createHandoffQueue({
    files,
    journal: createHandoffJournal(memoryAppData().appData),
    sessionsOf: async () => [{ id: session, cwd: env }],
    listedNow: () => {
      checking.resolve()
      return listed.promise
    },
    listedAfresh: () => listed.promise,
    terminalOf: () => undefined,
    isChanging: () => false,
    beginTyping: () => false,
    endTyping: () => {},
    platform: 'posix',
    words: () => documentWords(),
    now: () => new Date('2026-12-12T10:00:00.000Z'),
    pause: async () => {},
    changed: () => {},
    log: { error: vi.fn() }
  })
  const sending = queue.send(env, { id, prototype, instruction: 'Überarbeite die Kundenliste.', items }, session)
  try {
    const keys = queue.runningKeys()
    const early = await Promise.race([checking.promise, sending])
    const during = { keys: queue.runningKeys(), count: queue.running(), records: queue.of(env) }
    listed.resolve({ status: 'running', location: 'background' })
    expect(await sending).toEqual({ ok: true, state: 'waiting' })
    expect(early).toBeUndefined()
    expect(keys).toHaveLength(1)
    expect(during.records).toMatchObject([{ id, state: 'waiting' }])
    expect(during.keys).toEqual(keys)
    expect(during.count).toBe(1)
    expect(queue.runningKeys()).toEqual(keys)
  } finally {
    queue.dispose()
  }
})
