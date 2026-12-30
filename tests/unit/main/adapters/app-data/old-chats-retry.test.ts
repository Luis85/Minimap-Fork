/** remote-control/482: Nach dem Löschen von A liest die frühere App auch die letzte Runde von B. */
import * as fs from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, expect, it, vi } from 'vitest'
import { createAppData } from '@src/main/adapters/app-data'
import { APP_FILES } from '@src/main/ports/app-data'
import { idOf } from '@src/main/adapters/app-data/chat-text'
import { dropOldChats } from '@src/main/adapters/app-data/old-chats'
import { markOf, withTail } from '@src/main/adapters/app-data/native-history-tail'
import { chat } from './native-history.testutil'

vi.mock('node:fs', async (original) => {
  const actual = await original<typeof import('node:fs')>()
  return { ...actual, renameSync: vi.fn(actual.renameSync) }
})

const actual = await vi.importActual<typeof import('node:fs')>('node:fs')
let folder: string | undefined
afterEach(() => {
  vi.mocked(fs.renameSync).mockReset().mockImplementation(actual.renameSync)
  if (folder) fs.rmSync(folder, { recursive: true, force: true })
  folder = undefined
})

function example(version = 1) {
  folder = fs.mkdtempSync(join(tmpdir(), 'minimap-chat-retry-'))
  const directory = folder
  const files = {
    whole: join(directory, APP_FILES.nativeSessions),
    tail: join(directory, APP_FILES.nativeSessionsTail)
  }
  const gone = chat(0, 1)
  const kept = chat(1, 1)
  const newer = chat(1, 2)
  const entries = [gone, kept]
  const { conversation } = newer
  const entry = { ...newer, conversation: { ...conversation, history: conversation.history.slice(1) } }
  const end = { format: 1, base: markOf(entries), entries: [{ from: 1, entry }] }
  fs.writeFileSync(files.whole, JSON.stringify({ version: 1, format: 1, entries }))
  fs.writeFileSync(files.tail, JSON.stringify({ version, ...end }))
  const drop = () => dropOldChats({ files, ids: [idOf(gone)], retryBusy: false })
  const read = () => [fs.readFileSync(files.whole, 'utf8'), fs.readFileSync(files.tail, 'utf8')] as const
  const joined = () => {
    const data = createAppData((name) => join(directory, name))
    const whole = data.read(APP_FILES.nativeSessions)
    const tail = data.read(APP_FILES.nativeSessionsTail)
    if (!whole.ok || !tail.ok) throw new Error('Bestand nicht lesbar')
    return withTail(whole.value, tail.value)
  }
  return { files, drop, read, joined, gone, newer }
}

it('belässt einen Bestand mit neuerer Version des Endes unverändert', () => {
  const { drop, read } = example(2)
  const before = read()
  expect.soft(drop()).toBe(false)
  expect(read()).toEqual(before)
})

it.each([false, true])('erhält Bs letzte Runde beim Löschen von A, zweites Ersetzen scheitert: %s', (fail) => {
  const { files, drop, joined, gone, newer } = example()
  expect(joined()).toMatchObject({ value: { entries: [gone, newer] } })
  if (fail) {
    let blocked = false
    vi.mocked(fs.renameSync).mockImplementation((from, to) => {
      if (to === files.tail) {
        blocked = true
        throw Object.assign(new Error('Datei belegt'), { code: 'EBUSY' })
      }
      actual.renameSync(from, to)
    })
    expect(drop()).toBe(false)
    expect(blocked).toBe(true)
    vi.mocked(fs.renameSync).mockImplementation(actual.renameSync)
  }
  expect(drop()).toBe(true)
  expect(joined()).toMatchObject({ value: { entries: [newer] } })
})
