/** Das Kostenbuch schreibt nur, was sich änderte (remote-control/381): Bestand und Änderungen daneben. */
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createAppData } from '@src/main/adapters/app-data'
import { costBookChangesFile, costBookFile } from '@src/main/adapters/app-data/cost-book-file'
import { jsonCosts } from '@src/main/adapters/app-data/cost-profile'
import { changedSessions } from '@src/main/costs/same-reading'
import type { AppData } from '@src/main/ports/app-data'
import type { CostBookContent } from '@src/main/ports/cost-profile'

const ENVIRONMENT = '/work/demo'
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const ids = (count: number) => Array.from({ length: count }, (_, n) => id(n))
/** `missing` steht für den Stand einer Session. */
const content = (done: readonly string[], count = 40): CostBookContent => ({
  sessions: Object.fromEntries(
    ids(count).map((sessionId) => [sessionId, { sessionId, subagents: {}, missing: done.includes(sessionId) }])
  ) as CostBookContent['sessions'],
  links: {}
})

let folder: string
let whole: string
let changes: string
beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'minimap-cost-store-'))
  whole = join(folder, costBookFile(ENVIRONMENT, 'posix'))
  changes = join(folder, costBookChangesFile(ENVIRONMENT, 'posix'))
})
afterEach(() => rmSync(folder, { recursive: true, force: true }))

const appData = () => createAppData((file) => join(folder, file))
/** Wie nach einem Neustart: nichts im Speicher. */
const costs = (data: AppData = appData()) => jsonCosts(data, 'posix')
function doneOf(): string[] {
  const read = costs().readBook(ENVIRONMENT)
  if (!read.ok) throw new Error(read.reason)
  expect(read.value.dropped).toBe(false)
  return Object.values(read.value.content.sessions).flatMap((one) => (one.missing ? [one.sessionId] : []))
}
const text = (path: string) => readFileSync(path, 'utf8')

it('schreibt nur die geänderten Sessions und findet sie nach einem Neustart', () => {
  costs().saveBook(ENVIRONMENT, content([]))
  const before = text(whole)
  const store = costs()
  store.readBook(ENVIRONMENT)
  store.saveBook(ENVIRONMENT, content([id(3)]), new Set([id(3)]))
  store.saveBook(ENVIRONMENT, content([id(3), id(7)]), new Set([id(7)]))
  expect(text(whole)).toBe(before)
  expect(Object.keys(JSON.parse(text(changes)).sessions)).toEqual([id(3), id(7)])
  expect(doneOf()).toEqual([id(3), id(7)])
})

it('nimmt die Änderungen einer früheren Sitzung mit, wenn neue dazukommen', () => {
  const first = costs()
  first.saveBook(ENVIRONMENT, content([]))
  first.saveBook(ENVIRONMENT, content([id(3)]), new Set([id(3)]))
  const second = costs()
  second.readBook(ENVIRONMENT)
  second.saveBook(ENVIRONMENT, content([id(3), id(4)]), new Set([id(4)]))
  expect(doneOf()).toEqual([id(3), id(4)])
})

it('schreibt den ganzen Bestand, sobald sich viele Sessions änderten; alte Änderungen zählen dann nicht mehr', () => {
  const store = costs()
  store.saveBook(ENVIRONMENT, content([]))
  store.saveBook(ENVIRONMENT, content([id(30)]), new Set([id(30)]))
  const many = ids(21)
  store.saveBook(ENVIRONMENT, content(many), new Set(many))
  expect(JSON.parse(text(whole)).sessions[id(0)].missing).toBe(true)
  // Session 30 steht noch in der alten Datei daneben, gilt aber nur zum vorigen Bestand.
  expect(text(changes)).toContain(id(30))
  expect(doneOf()).toEqual(many)
})

it('liest einen Bestand ohne Kennung und schreibt ihn einmal ganz, damit Änderungen dazu passen', () => {
  const { sessions, links } = content([])
  writeFileSync(whole, JSON.stringify({ version: 1, format: 3, environment: ENVIRONMENT, sessions, links }, null, 2))
  const store = costs()
  expect(store.readBook(ENVIRONMENT)).toMatchObject({ ok: true, value: { dropped: false } })
  store.saveBook(ENVIRONMENT, content([id(1)]), new Set([id(1)]))
  expect(existsSync(changes)).toBe(false)
  expect(doneOf()).toEqual([id(1)])
})

it('übergeht Änderungen, wenn eine ältere App den Bestand neu schrieb', () => {
  const store = costs()
  store.saveBook(ENVIRONMENT, content([]))
  store.saveBook(ENVIRONMENT, content([id(1)]), new Set([id(1)]))
  const later = text(changes)
  writeFileSync(changes, later)
  expect(doneOf()).toEqual([id(1)])
  const { stand: _stand, ...older } = JSON.parse(text(whole))
  writeFileSync(whole, JSON.stringify(older))
  expect(doneOf()).toEqual([])
})

it('meldet beschädigte Änderungen einmal und ersetzt sie mit dem nächsten Speichern', () => {
  const store = costs()
  store.saveBook(ENVIRONMENT, content([]))
  store.saveBook(ENVIRONMENT, content([id(1)]), new Set([id(1)]))
  writeFileSync(changes, text(changes).slice(0, 40))
  const next = costs()
  const read = next.readBook(ENVIRONMENT)
  expect(read).toMatchObject({ ok: true, value: { dropped: true } })
  expect(read.ok && Object.keys(read.value.content.sessions)).toHaveLength(40)
  next.saveBook(ENVIRONMENT, content([id(2)]))
  expect(doneOf()).toEqual([id(2)])
})

it('nimmt beim Beenden alles in den Bestand, und nur dann, wenn etwas daneben steht', () => {
  const store = costs()
  store.saveBook(ENVIRONMENT, content([]))
  const before = text(whole)
  expect(store.settleBook(ENVIRONMENT, content([]))).toBe('stored')
  expect(text(whole)).toBe(before)
  store.saveBook(ENVIRONMENT, content([id(1)]), new Set([id(1)]))
  expect(store.settleBook(ENVIRONMENT, content([id(1)]))).toBe('stored')
  expect(JSON.parse(text(whole)).sessions[id(1)].missing).toBe(true)
  expect(doneOf()).toEqual([id(1)])
})

it('liest nichts, solange die Änderungen nicht lesbar sind, damit niemand sie überschreibt', () => {
  const store = costs()
  store.saveBook(ENVIRONMENT, content([]))
  store.saveBook(ENVIRONMENT, content([id(1)]), new Set([id(1)]))
  const data = appData()
  const read: AppData['read'] = (file) =>
    file.endsWith('-changes.json') ? { ok: false, reason: 'io' } : data.read(file)
  expect(costs({ ...data, read }).readBook(ENVIRONMENT)).toEqual({ ok: false, reason: 'io' })
})

it('behält eine Änderung, deren Schreiben scheiterte, für das nächste Mal', () => {
  const data = appData()
  const update = vi.fn(data.update)
  const store = costs({ ...data, update })
  store.saveBook(ENVIRONMENT, content([]))
  update.mockReturnValueOnce({ ok: false, reason: 'io' })
  expect(store.saveBook(ENVIRONMENT, content([id(1)]), new Set([id(1)]))).toBe('io')
  expect(store.saveBook(ENVIRONMENT, content([id(1)]), new Set([id(1)]))).toBe('stored')
  expect(doneOf()).toEqual([id(1)])
})

it('nennt geänderte und neue Sessions; fehlt eine, muss alles neu geschrieben werden', () => {
  const before = { sessions: content([], 3).sessions }
  expect(changedSessions(before, { sessions: content([], 3).sessions })).toEqual([])
  expect(changedSessions(before, { sessions: content([id(1)], 4).sessions })).toEqual([id(1), id(3)])
  expect(changedSessions(before, { sessions: content([], 2).sessions })).toBeUndefined()
})
