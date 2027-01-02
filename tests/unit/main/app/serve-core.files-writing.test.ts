/** Dateiänderungen über die CLI mit zwei Ordnern am selben Kern ohne Fenster (dateien/94). */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it, vi } from 'vitest'
import { sha1OfBytes } from '@src/main/adapters/node-hash'
import { asObject } from '@src/shared/util/as-object'
import { writeExamples } from '@tests/support/file-examples'
import { started, useComposeFolder } from './compose-fakes'
import { project, serveFolders } from './serve-core.board.testutil'

useComposeFolder()

const path = 'Plan.md'
const examples = writeExamples(path)
const args = (verb: string, input: object) => ['files', verb, JSON.stringify(input)]

it('speichert nur über den gelesenen Stand und löscht nur im Ordner des Tokens', async () => {
  const folder = project()
  const other = project()
  const { ask } = await serveFolders([folder, other])
  const target = join(folder, path)
  writeFileSync(join(other, path), 'Fremd')
  const save = (input: object) => ask(folder, args('save', { path, ...input }))
  const first = await save({ text: 'Anfang', expectedHash: null })
  expect(first).toMatchObject({ ok: true, result: { hash: sha1OfBytes(Buffer.from('Anfang')) } })
  const next = { text: 'Fortsetzung', expectedHash: first.result['hash'] }
  writeFileSync(target, 'Zwischenstand')
  expect(await save(next)).toMatchObject({ ok: false, reason: 'changed' })
  expect(readFileSync(target, 'utf8')).toBe('Zwischenstand')
  expect(await save({ ...next, overwrite: true })).toMatchObject({ ok: true })
  expect(readFileSync(target, 'utf8')).toBe('Fortsetzung')
  expect(await ask(folder, args('delete', examples['files.delete']))).toMatchObject({
    ok: true,
    result: [{ path, result: 'deleted' }]
  })
  expect(existsSync(target)).toBe(false)
  expect(readFileSync(join(other, path), 'utf8')).toBe('Fremd')
  expect(started.order).not.toContain('fenster.start')
})

it('trennt Bilder und Prüfnotizen je Ordner und erlaubt dem externen Client den Abschluss', async () => {
  const folder = project()
  const other = project()
  for (const root of [folder, other]) writeFileSync(join(root, path), '# Plan')
  const { ask } = await serveFolders([folder, other])
  for (const [verb, file] of [
    ['export-diagram', 'Plan.png'],
    ['save-document-image', 'Bilder/Bild.png']
  ] as const) {
    const input = examples[`files.${verb}`]
    expect(await ask(folder, args(verb, input))).toMatchObject({ ok: true, result: { path: file } })
    expect(readFileSync(join(folder, file), 'base64')).toBe(input.data)
    expect(existsSync(join(other, file))).toBe(false)
  }
  const note = (input: object) => ask(folder, args('save-review-note', input))
  const created = await note(examples['files.save-review-note'])
  expect(created).toMatchObject({ ok: true, result: { note: { path, status: 'open' } } })
  const id = asObject(created.result['note'])['id']
  expect(await note({ action: 'status', status: 'done', id, version: created.result['version'] })).toMatchObject({
    ok: true,
    result: { note: { id, status: 'done' } }
  })
  expect((await ask(other, args('review-notes', { path }))).result).toMatchObject({ notes: [] })
})

it('trennt lokale Fassungen selbst bei gleichem Pfad und bekannter Kennung', async () => {
  const folder = project()
  const other = project()
  for (const root of [folder, other]) writeFileSync(join(root, path), 'Unverändert')
  const { ask } = await serveFolders([folder, other])
  const history = (action: string, input: object, root = folder) => ask(root, args('history-' + action, input))
  const named = await history('name', examples['files.history-name'])
  expect(named).toMatchObject({ ok: true, result: { entries: [{ path, name: 'Anfang' }] } })
  const entries = named.result['entries']
  if (!Array.isArray(entries)) throw new Error('Fassungen fehlen')
  const selection = { path, id: asObject(entries[0])['id'] }
  expect(await history('open', selection)).toMatchObject({ ok: true, result: { text: 'Entwurf' } })
  expect(await history('open', selection, other)).toMatchObject({ ok: false, reason: 'missing' })
  expect(await history('checkpoint', examples['files.history-checkpoint'])).toMatchObject({ ok: true })
  expect(await history('restore', { ...selection, current: 'Jetzt' })).toMatchObject({
    ok: true,
    result: { text: 'Entwurf' }
  })
  expect(await history('remove', selection)).toMatchObject({ ok: true })
  expect(await history('open', selection)).toMatchObject({ ok: false, reason: 'missing' })
  expect((await history('list', { path })).result).toMatchObject({ entries: [{ kind: 'before' }, { kind: 'review' }] })
  expect((await history('list', { path }, other)).result).toEqual({ entries: [] })
  expect(readFileSync(join(folder, path), 'utf8')).toBe('Unverändert')
})

it('lässt mit Sehen nur die beiden lesenden Aktionen der Historie durch', async () => {
  const folder = project()
  writeFileSync(join(folder, path), 'Alt')
  const { ask } = await serveFolders([folder], { level: 'see' })
  for (const [operation, input] of Object.entries(examples)) {
    const reply = await ask(folder, args(operation.slice('files.'.length), input))
    if (operation === 'files.history-list') expect(reply).toMatchObject({ ok: true, result: { entries: [] } })
    else if (operation === 'files.history-open') expect(reply.reason).toBe('missing')
    else expect(reply.reason, operation).toBe('access-pending')
  }
  expect(readFileSync(join(folder, path), 'utf8')).toBe('Alt')
})

// Eine volle Platte nach den ersten Bytes, nur beim Speichern des Testtextes.
const abort = vi.hoisted(() => ({ text: 'Dieser Stand bleibt unvollständig', triggered: false }))
vi.mock('node:fs/promises', async (original) => {
  const fs = await original<typeof import('node:fs/promises')>()
  return {
    ...fs,
    async writeFile(...args: Parameters<typeof fs.writeFile>) {
      if (args[1] !== abort.text) return fs.writeFile(...args)
      await fs.writeFile(args[0], abort.text.slice(0, 5), args[2])
      abort.triggered = true
      throw Object.assign(new Error('Abbruch'), { code: 'ENOSPC' })
    }
  }
})

it('lässt beim Abbruch mitten im Schreiben den alten Stand und keine halbe Datei zurück', async () => {
  const folder = project()
  const file = join(folder, path)
  writeFileSync(file, 'Alt')
  const { ask } = await serveFolders([folder])
  const before = readdirSync(folder)
  const expectedHash = sha1OfBytes(Buffer.from('Alt'))
  const reply = await ask(folder, args('save', { path, expectedHash, text: abort.text }))
  expect(abort.triggered).toBe(true)
  expect(reply).toMatchObject({ ok: false, reason: 'failed' })
  expect(readFileSync(file, 'utf8')).toBe('Alt')
  expect(readdirSync(folder)).toEqual(before)
  expect((await ask(folder, args('history-list', { path }))).result).toEqual({ entries: [] })
})
