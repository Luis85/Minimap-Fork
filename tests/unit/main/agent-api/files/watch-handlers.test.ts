/** Die Dateioperationen am Tor: einzelne Leser, unabhängige Suchen und die Vorschau im richtigen Feld. */
import { expect, it, vi } from 'vitest'
import { createAgentApiGate } from '@src/main/agent-api'
import { fileWatchHandlers, type FileWatchHandlerParts } from '@src/main/agent-api/files/watch-handlers'
import { fileWatches } from '@src/shared/agent-api/operations/watch-files'
import { entryPath } from '@src/shared/brands'
import { wid } from '@tests/fakes/connection'
import { servicesOf } from '@tests/fakes/agent-board'
import { fileWatchingServices } from '@tests/fakes/file-watching-services'
import { memoryFiles } from '@tests/fakes/memory-files'
import { codex, owner, U } from '@tests/support/agent-api-example'
import { deferred } from '@tests/support/deferred'

const path = 'eins.md'
const files = Object.assign(memoryFiles({ [path]: 'Eins' }), { writing: () => ({ busy: false, stamp: 0 }) })
const allowed = () => ({ ok: true, level: 'control' }) as const

function atGate(parts: Omit<FileWatchHandlerParts, 'files'>, streamBufferBytes?: number) {
  return createAgentApiGate({
    operations: fileWatches,
    ...(streamBufferBytes !== undefined && { streamBufferBytes }),
    handlers: fileWatchHandlers({ ...parts, files }),
    access: { check: allowed, peek: allowed, onChange: () => ({ dispose() {} }) }
  })
}

it('liest denselben Text einmal und als ersten Stand; kein Ausweg über den Pfad', async () => {
  const gate = atGate({ services: fileWatchingServices({ files }) })
  const read = (file: string) => gate.answer({ caller: codex, operation: 'files.read', input: { path: file } })
  expect(await read('../eins.md')).toMatchObject({ reason: 'outside-scope' })
  const answer = await read(path)
  expect(answer).toMatchObject({ ok: true, value: { kind: 'text', text: 'Eins' } })
  const opened = await gate.subscribe({ caller: codex, operation: 'files.watch', input: { path } })
  if ('reason' in opened || 'reason' in answer) throw new Error('Datei fehlt')
  for await (const first of opened) {
    expect(first).toMatchObject({ snapshot: answer.value })
    break
  }
})

it('erhält auch die Stücke vor dem ersten Abruf und endet nach dem letzten', async () => {
  const dispose = vi.fn()
  const services = servicesOf({
    fileSearch: {
      create: () => ({
        for: () => ({
          start(_subscriber, searchId, emit) {
            for (const file of ['eins', 'zwei', 'drei']) {
              emit({ searchId, files: [file], truncated: false, unreadable: 0, done: file === 'drei' })
            }
            return { dispose }
          }
        })
      })
    }
  })
  const opened = await atGate({ services }).subscribe({ caller: codex, operation: 'files.search', input: {} })
  if ('reason' in opened) throw new Error(opened.reason)
  const all = []
  for await (const element of opened) all.push(element)
  expect(all).toMatchObject([
    { snapshot: { files: ['eins'] } },
    { change: { files: ['zwei'] } },
    { change: { files: ['drei'], done: true } },
    { ended: true }
  ])
  expect(dispose).toHaveBeenCalledOnce()
  const slow = await atGate({ services }, 1).subscribe({ caller: codex, operation: 'files.search', input: {} })
  if ('reason' in slow) throw new Error(slow.reason)
  const pending = []
  for await (const element of slow) pending.push(element)
  expect(pending).toMatchObject([
    { snapshot: { files: ['eins'] } },
    { missed: true, snapshot: { files: ['drei'], truncated: true, done: true } },
    { ended: true }
  ])
})

it('beendet nur die abbestellte Textsuche, auch bei gleicher Nummer', async () => {
  const stop = vi.fn()
  const services = servicesOf({
    textSearch: {
      create: () => ({
        for: () => ({
          start(subscriber, { searchId }, emit) {
            emit({ searchId, matches: [], truncated: false, done: false })
            return { dispose: () => stop(subscriber) }
          }
        })
      })
    }
  })
  const gate = atGate({ services })
  const start = () =>
    gate.subscribe({ caller: codex, operation: 'files.search-text', input: { query: 'a', searchId: 7 } })
  const [one, two] = await Promise.all([start(), start()])
  if ('reason' in one || 'reason' in two) throw new Error('Suche fehlt')
  for (const stream of [one, two]) {
    for await (const first of stream) {
      expect(first).toMatchObject({ snapshot: { searchId: 7 } })
      break
    }
  }
  expect(stop).toHaveBeenCalledTimes(2)
  expect(stop.mock.calls[0]?.[0]).not.toBe(stop.mock.calls[1]?.[0])
})

it('nur der Besitzer wechselt die Datei im Feld, der Agent darf dieselbe neu zeigen', async () => {
  const show = vi.fn()
  const showAgain = vi.fn()
  const field = {
    included: true,
    shown: () => ({ root: U, entry: entryPath(path), ticketCopy: false }),
    begin: () => () => true,
    showAgain,
    show
  }
  const gate = atGate({ services: fileWatchingServices({ files }), previewFields: { field: () => field } })
  const operation = 'files.show-preview'
  const input = { slot: 'p1', path: 'zwei.md' }
  expect(await gate.answer({ caller: codex, operation, input })).toMatchObject({ reason: 'not-visible' })
  expect(show).not.toHaveBeenCalled()
  expect(await gate.answer({ caller: codex, operation, input: { ...input, path } })).toMatchObject({ ok: true })
  expect(await gate.forWindow.answer({ caller: owner, operation, input })).toMatchObject({ ok: true })
  expect(show).toHaveBeenCalledOnce()
  expect(showAgain).toHaveBeenCalledOnce()
})

it('nur der Besitzer schließt die Vorschau und bleibt dabei an sein Fenster gebunden', async () => {
  const show = vi.fn()
  const field = vi.fn(() => ({
    included: true,
    shown: () => undefined,
    begin: () => () => true,
    showAgain: vi.fn(),
    show
  }))
  const gate = atGate({ services: fileWatchingServices({ files }), previewFields: { field } })
  const operation = 'files.show-preview'
  const input = { slot: 'p1', window: wid(2) }
  expect(await gate.answer({ caller: codex, operation, input })).toMatchObject({ reason: 'not-visible' })
  expect(show).not.toHaveBeenCalled()
  expect(await gate.forWindow.answer({ caller: { ...owner, window: wid(1) }, operation, input })).toMatchObject({
    ok: true
  })
  expect(field).toHaveBeenLastCalledWith(U, 'p1', wid(1))
  expect(show).toHaveBeenCalledWith(undefined, expect.any(Function))
})

it('endet beim Schließen der Umgebung auch während der Leser auf eine Änderung wartet', async () => {
  let open = true
  const services = fileWatchingServices({ files }, () => (open ? [U] : []))
  const gate = atGate({ services })
  const stream = await gate.subscribe({ caller: codex, operation: 'files.watch-folder', input: { path: '' } })
  if ('reason' in stream) throw new Error(stream.reason)
  const reader = stream[Symbol.asyncIterator]()
  expect((await reader.next()).value).toMatchObject({ snapshot: { folder: '', entries: [{ name: path }] } })
  const next = reader.next()
  open = false
  services.environmentClosed()
  expect((await next).value).toEqual({ reason: 'environment-not-open' })
})

it('liefert einen begrenzten Anfang aller Suchstücke und gibt den Suchlauf frei', async () => {
  const dispose = vi.fn()
  const services = servicesOf({
    fileSearch: {
      create: () => ({
        for: () => ({
          start(_subscriber, searchId, emit) {
            emit({ searchId, files: ['eins'], truncated: false, unreadable: 0, done: false })
            const files = Array.from({ length: 205 }, (_, i) => `pfad/${i}.md`)
            emit({ searchId, files, truncated: false, unreadable: 1, done: false })
            emit({ searchId, files: ['zu spät'], truncated: false, unreadable: 3, done: true })
            return { dispose }
          }
        })
      })
    }
  })
  const answer = await atGate({ services }).answer({
    caller: codex,
    operation: 'files.search-snapshot',
    input: { searchId: 7 }
  })
  expect(answer).toMatchObject({ ok: true, value: { searchId: 7, truncated: true, unreadable: 1 } })
  expect(answer).toHaveProperty('value.files.length', 200)
  expect(answer).toHaveProperty('value.files.0', 'eins')
  expect(answer).toHaveProperty('value.files.199', 'pfad/198.md')
  expect(dispose).toHaveBeenCalledOnce()
})

it('beendet eine wartende Suchmomentaufnahme beim Abbruch ihres Aufrufers', async () => {
  const controller = new AbortController()
  const dispose = vi.fn()
  const started = deferred<void>()
  const services = servicesOf({
    textSearch: {
      create: () => ({
        for: () => ({
          start() {
            started.resolve()
            return { dispose }
          }
        })
      })
    }
  })
  const pending = atGate({ services }).answer({
    caller: codex,
    operation: 'files.search-text-snapshot',
    input: { query: 'finden' },
    signal: controller.signal
  })
  await started.promise
  controller.abort()
  expect(await pending).toMatchObject({ reason: 'operation-failed' })
  expect(dispose).toHaveBeenCalledOnce()
})
