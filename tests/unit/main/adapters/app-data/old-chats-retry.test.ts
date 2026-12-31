/** remote-control/490: Nach dem Löschen von A liest die frühere App auch die letzte Runde von B. */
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
  return { ...actual, renameSync: vi.fn(actual.renameSync), writeFileSync: vi.fn(actual.writeFileSync) }
})

const actual = await vi.importActual<typeof import('node:fs')>('node:fs')
let folder: string | undefined
afterEach(() => {
  vi.mocked(fs.renameSync).mockReset().mockImplementation(actual.renameSync)
  vi.mocked(fs.writeFileSync).mockClear()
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
  return { files, drop, read, joined, gone, newer, directory }
}

it('belässt einen Bestand mit neuerer Version des Endes unverändert', () => {
  const { drop, read } = example(2)
  const before = read()
  expect.soft(drop()).toBe(false)
  expect(read()).toEqual(before)
})

function interrupted(before: 'whole' | 'tail') {
  const state = example()
  const original = state.read()
  vi.mocked(fs.renameSync).mockImplementation((from, to) => {
    if (to === state.files[before]) throw Object.assign(new Error('Datei belegt'), { code: 'EBUSY' })
    actual.renameSync(from, to)
  })
  expect(state.drop()).toBe(false)
  vi.mocked(fs.renameSync).mockImplementation(actual.renameSync)
  const name = fs.readdirSync(state.directory).find((file) => file.endsWith('.pending'))
  if (!name) throw new Error('Marke fehlt')
  const marker = join(state.directory, name)
  expect(fs.readFileSync(marker, 'utf8')).toBe('')
  if (before === 'whole') expect(state.read()).toEqual(original)
  else expect(state.read()[0]).not.toBe(original[0])
  return { ...state, marker }
}

it('nutzt die leere Marke nach Abbruch vor dem ersten Ersetzen erneut', () => {
  const { drop, joined, newer, marker } = interrupted('whole')
  const write = vi.mocked(fs.writeFileSync)
  write.mockClear()
  expect(drop()).toBe(true)
  expect(write).toHaveBeenCalledWith(marker, '', { flag: 'wx', flush: true })
  expect(write.mock.results).toContainEqual({ type: 'throw', value: expect.objectContaining({ code: 'EEXIST' }) })
  expect(joined()).toMatchObject({ value: { entries: [newer] } })
  expect(fs.existsSync(marker)).toBe(false)
})

it.each(['whole', 'tail'] as const)('lehnt eine gefüllte Marke beim Wiederholen vor %s ab', (before) => {
  const { drop, read, marker } = interrupted(before)
  const saved = read()
  fs.writeFileSync(marker, 'fremd')
  expect(drop()).toBe(false)
  expect(read()).toEqual(saved)
  expect(fs.readFileSync(marker, 'utf8')).toBe('fremd')
})

it.skipIf(process.platform === 'win32')('folgt vor dem ersten Ersetzen keinem Link auf eine leere Datei', () => {
  const { drop, read, marker, directory } = interrupted('whole')
  const saved = read()
  const other = join(directory, 'leer')
  fs.writeFileSync(other, '')
  fs.rmSync(marker)
  fs.symlinkSync(other, marker)
  expect(drop()).toBe(false)
  expect(read()).toEqual(saved)
  expect(fs.lstatSync(marker).isSymbolicLink()).toBe(true)
})

it('akzeptiert kein Verzeichnis als Marke nach dem ersten Ersetzen', () => {
  const { drop, read, marker } = interrupted('tail')
  const saved = read()
  fs.rmSync(marker)
  fs.mkdirSync(marker)
  expect(drop()).toBe(false)
  expect(read()).toEqual(saved)
  expect(fs.lstatSync(marker).isDirectory()).toBe(true)
})

it('erhält Bs letzte Runde beim Löschen von A', () => {
  const { drop, joined, gone, newer } = example()
  expect(joined()).toMatchObject({ value: { entries: [gone, newer] } })
  expect(drop()).toBe(true)
  expect(joined()).toMatchObject({ value: { entries: [newer] } })
})

it('nimmt das Löschen nach dem ersten Ersetzen wieder auf und erhält Bs letzte Runde', () => {
  const { drop, joined, newer, marker, files, directory } = interrupted('tail')
  files.tail = `${directory}/./${APP_FILES.nativeSessionsTail}`
  expect(drop()).toBe(true)
  expect(joined()).toMatchObject({ value: { entries: [newer] } })
  expect(fs.existsSync(marker)).toBe(false)
})

it('bindet ein fremdes Ende beim Kürzen nicht versehentlich an den übrig gebliebenen Chat', () => {
  const { files, gone, joined, drop, read } = example()
  const tail = {
    version: 1,
    format: 1,
    base: markOf([chat(1, 1)]),
    entries: [gone, chat(1, 2, 'überholt')].map((entry) => ({ from: 0, entry }))
  }
  fs.writeFileSync(files.tail, JSON.stringify(tail))
  expect(joined()).toEqual({ reason: 'stale' })
  expect(drop()).toBe(true)
  expect(joined()).toEqual({ reason: 'stale' })
  for (const text of read()) expect(text).not.toContain(idOf(gone))
})

it('meldet erst Erfolg, wenn das passende Ende nach mehreren Fehlversuchen wieder lesbar ist', () => {
  const { files, gone, joined, drop, read, newer, directory } = example()
  const tail = JSON.parse(read()[1])
  tail.entries.push({ from: 0, entry: gone })
  fs.writeFileSync(files.tail, JSON.stringify(tail))
  let shortened = false
  vi.mocked(fs.renameSync).mockImplementation((from, to) => {
    if (shortened && to === files.tail) throw new Error('belegt')
    actual.renameSync(from, to)
    if (to === files.whole) shortened = true
  })
  expect(drop()).toBe(false)
  expect(shortened).toBe(true)
  for (const text of read()) expect(text).not.toContain(idOf(gone))
  expect(drop()).toBe(false)
  vi.mocked(fs.renameSync).mockImplementation(actual.renameSync)
  expect(drop()).toBe(true)
  expect(joined()).toMatchObject({ value: { entries: [newer] } })
  expect(fs.readdirSync(directory)).toHaveLength(2)
})

it('lässt ein neueres Chatformat unverändert', () => {
  const { files, drop, read } = example()
  fs.writeFileSync(files.whole, JSON.stringify({ ...JSON.parse(read()[0]), format: 2 }))
  const before = read()
  expect(drop()).toBe(false)
  expect(read()).toEqual(before)
})

it('räumt die verwaiste leere Marke auf, wenn das Ende inzwischen anderweitig ersetzt wurde', () => {
  const { files, drop, joined, directory } = example()
  vi.mocked(fs.renameSync).mockImplementation((from, to) => {
    if (to === files.tail) throw new Error('belegt')
    actual.renameSync(from, to)
  })
  expect(drop()).toBe(false)
  vi.mocked(fs.renameSync).mockImplementation(actual.renameSync)
  const foreign = { version: 1, format: 1, base: 'fremd', entries: [{ from: 0, entry: chat(1, 2) }] }
  fs.writeFileSync(files.tail, JSON.stringify(foreign))
  expect(drop()).toBe(true)
  expect(joined()).toEqual({ reason: 'stale' })
  expect(fs.readdirSync(directory)).toHaveLength(2)
})
