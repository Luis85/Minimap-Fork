/** Schutz vor Änderungen am falschen Dokument oder am Datenordner (dateien/94). */
import { join } from 'node:path'
import { parse } from 'valibot'
import { it, expect, vi, onTestFinished } from 'vitest'
import { jsonEditor } from '@src/main/adapters/app-data/editor-profile'
import { createFileWriting } from '@src/main/explorer/file-writing'
import { clientIdSchema } from '@src/shared/agent-api/caller'
import { entryPath, absolutePath } from '@src/shared/brands'
import { memoryFiles } from '../../../fakes/memory-files'
import { writingOver } from '../../../fakes/file-writing'
import { deferred } from '../../../support/deferred'
import { settingDefaults, type SettingKey } from '@src/shared/settings'
import { memoryAppData } from '../../../fakes/app-data'
import { contentsOf, dataFolderWorld, linkTo } from '../../../files/data-folder-world'

const path = entryPath('Plan.md')
const save = { path, text: 'Neu', expectedHash: null, overwrite: true }
const outside = { reason: 'outside' }
const credential = { reason: 'credential-file' }

async function setup() {
  const world = await dataFolderWorld(
    'above',
    { 'Privat.md': 'Alt' },
    {
      dataName: 'profil/daten',
      credentials: ['Schlüssel.md', 'Bild.jpg'],
      beside: { [path]: 'Alt', 'Ordner/A.md': 'Alt', 'Ordner/Schlüssel.md': 'Privat', 'Depot/.git/config': 'Git' }
    }
  )
  onTestFinished(world.dispose)
  const { environment, files } = world
  const trash = vi.fn(async () => {})
  const editor = jsonEditor(memoryAppData().appData)
  const settings = { get: <K extends SettingKey>(key: K) => settingDefaults()[key] }
  const write = createFileWriting({ files, trash, editor, settings, log: { error: vi.fn() } })
  const owner = write(environment, { kind: 'owner', environment })
  const external = write(environment, {
    kind: 'external',
    environment,
    client: parse(clientIdSchema, 'test'),
    connection: 'client'
  })
  return { world, owner, external, trash }
}

it('verweigert den ganzen Löschauftrag vor dem Papierkorb und vor dem endgültigen Löschen', async () => {
  const { world, external, trash } = await setup()
  const before = await contentsOf(world.environment)
  for (const permanent of [false, true]) {
    expect(await external.delete({ paths: [path, entryPath('profil')], permanent })).toEqual(outside)
    expect(await external.delete({ paths: [entryPath('Ordner')], permanent })).toEqual(credential)
    expect(await external.delete({ paths: [entryPath('Depot')], permanent })).toEqual(outside)
  }
  expect(trash).not.toHaveBeenCalled()
  expect(await contentsOf(world.environment)).toEqual(before)
})

it('prüft das Dokument einer Prüfnotiz auch beim Statuswechsel allein über die Kennung', async () => {
  const { world, owner, external } = await setup()
  const saved = await owner.saveReviewNote({ action: 'create', path: world.entry('Privat.md'), body: 'Privat' })
  if ('reason' in saved) throw new Error(saved.reason)
  const status = { action: 'status', id: saved.note.id, version: saved.version, status: 'review' } as const
  expect(await external.saveReviewNote(status)).toEqual(outside)
  expect(await owner.saveReviewNote(status)).toMatchObject({ note: { status: 'review' } })
})

it('prüft Verweise, Git, Quellen und neue Bildziele vor Änderungen', async () => {
  const { world, external } = await setup()
  await linkTo(join(world.environment, 'Ordner'), join(world.environment, 'Alias'))
  const before = await contentsOf(world.environment)
  for (const name of ['Alias/A.md', '.git/A.md', '../A.md']) {
    expect(await external.save({ ...save, path: entryPath(name) })).toEqual(outside)
    expect(await external.markdownHistory({ action: 'list', path: name })).toEqual(outside)
  }
  const secret = entryPath('Schlüssel.md')
  expect(await external.save({ ...save, path: secret })).toEqual(credential)
  expect(await external.exportDiagram({ path: secret, name: 'Test', format: 'svg', parts: [] })).toEqual(credential)
  expect(
    await external.saveDocumentImage({ path, folder: 'bilder', name: 'Bild', data: Uint8Array.of(255, 216, 255) })
  ).toEqual(credential)
  expect(await contentsOf(world.environment)).toEqual(before)
})

function abortable() {
  const files = memoryFiles({ 'Ordner/A.md': 'Alt', 'Plan.md': 'Text' })
  const environment = absolutePath('/projekt')
  const caller = { kind: 'plugin', environment, id: 'test' } as const
  const controller = new AbortController()
  const trash = vi.fn(async () => {})
  const writer = writingOver(files, { trash })(environment, caller, controller.signal)
  return { writer, controller, files, trash }
}

it.each([true, false])(
  'bricht während der rekursiven Prüfung vor dem ersten Löschen ab (endgültig: %s)',
  async (permanent) => {
    const { writer, controller, files, trash } = abortable()
    const started = deferred<void>()
    const release = deferred<void>()
    const list = files.list
    vi.spyOn(files, 'list').mockImplementationOnce(async (...args) => {
      started.resolve()
      await release.promise
      return list(...args)
    })
    const remove = vi.spyOn(files, 'remove')
    const pending = writer.delete({ paths: [path, entryPath('Ordner')], permanent })
    await started.promise
    controller.abort()
    release.resolve()
    await expect(pending).rejects.toBe(controller.signal.reason)
    expect(remove).not.toHaveBeenCalled()
    expect(trash).not.toHaveBeenCalled()
  }
)

it('beendet nach einem Abbruch das laufende Löschen und beginnt kein weiteres', async () => {
  const { writer, controller, files } = abortable()
  const remove = files.remove
  const removed = vi.spyOn(files, 'remove').mockImplementationOnce(async (...args) => {
    controller.abort()
    return remove(...args)
  })
  await expect(writer.delete({ paths: [path, entryPath('Ordner')], permanent: true })).rejects.toMatchObject({
    name: 'AbortError'
  })
  expect(removed).toHaveBeenCalledOnce()
})

it('prüft den Abbruch nach der letzten Pfadauflösung noch vor dem Papierkorb', async () => {
  const { writer, controller, files, trash } = abortable()
  const resolve = files.resolve
  vi.spyOn(files, 'resolve').mockImplementationOnce(async (...args) => {
    const found = await resolve(...args)
    controller.abort()
    return found
  })
  await expect(writer.delete({ paths: [path], permanent: false })).rejects.toMatchObject({ name: 'AbortError' })
  expect(trash).not.toHaveBeenCalled()
})

it('beginnt nach Abbruch bei der Pfadprüfung keinen Schreibvorgang', async () => {
  const { writer, controller, files } = abortable()
  const kind = files.kind
  vi.spyOn(files, 'kind').mockImplementationOnce(async (...args) => {
    const found = await kind(...args)
    controller.abort()
    return found
  })
  const update = vi.spyOn(files, 'update')
  await expect(writer.save(save)).rejects.toMatchObject({ name: 'AbortError' })
  expect(update).not.toHaveBeenCalled()
})
