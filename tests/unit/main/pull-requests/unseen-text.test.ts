/** Die Fassung im Kern schließt die Lücke zwischen der Prüfung in der Oberfläche und dem Schreiben (REL-154). */
import { mkdtemp, realpath, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, expect, it } from 'vitest'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { persist } from '@src/main/pull-requests/files'
import { newRecord, writeRecord } from '@src/main/pull-requests/records'
import { absolutePath, entryPath } from '@src/shared/brands'
import { parseRecord } from '@src/shared/pull-request-record'
import { id, root, setup } from './unsavable.testutil'

const input = { contextId: 'work', title: 'CSV', description: 'Export', branch: 'csv', base: 'main', tickets: [] }

let made: string | undefined
afterEach(async () => {
  if (made) await rm(made, { recursive: true, force: true })
  made = undefined
})

it('lehnt eine Änderung ab, wenn die Akte seit dem gezeigten Stand außen geändert wurde', async () => {
  const { shown, write, now, text, service } = await setup('')
  const { revision } = await shown()
  const foreign = text.replace('Export', 'Fremder Text')
  await write(foreign)
  const edit = { kind: 'edit' as const, id, title: 'CSV', description: 'Mein Text', tickets: [] }
  const blockers = { kind: 'dependencies' as const, id, request: { op: 'blockers' as const, refs: ['#3'] } }
  for (const action of [edit, blockers])
    expect(await service.change(root, revision, action)).toEqual({ reason: 'stale' })
  expect(await now()).toBe(foreign)
})

it('schreibt nicht über eine Akte, die sich nach dem Lesen und vor dem Schreiben geändert hat', async () => {
  made = await realpath(await mkdtemp(join(tmpdir(), 'minimap-pr-fremd-')))
  const folder = absolutePath(made)
  const path = entryPath('.minimap/pull-requests/pr-csv.md')
  await environmentFiles.makeFolder(folder, entryPath('.minimap/pull-requests'), { parents: true })
  const text = writeRecord(newRecord(id, input))
  const first = await environmentFiles.writeText(folder, path, text, 'absent')
  if ('reason' in first) throw Error(first.reason)
  const original = { ...parseRecord(text)!, root: folder, path, version: first.version }
  const foreign = text.replace('Export', 'Fremder Text')
  await environmentFiles.writeText(folder, path, foreign, { version: first.version })
  const own = { ...original.item, description: 'Mein Text' }
  expect(await persist(environmentFiles, folder, own, original)).toEqual({ reason: 'stale' })
  expect(await environmentFiles.readText(folder, path)).toMatchObject({ text: foreign })
})
