/**
 * Workflows schreiben gegen den Kern ohne Fenster mit zwei Ordnern (workflow-board/85), gefragt mit der CLI: Der ganze Weg
 * vom Entwurf zur Fassung und zurück wirkt nur im Ordner des Tokens, und die Fassung bleibt Byte für Byte gleich.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { workflow } from '@tests/support/autopilot-world'
import { started, useComposeFolder } from './compose-fakes'
import { project, serveFolders } from './serve-core.board.testutil'

useComposeFolder()

interface Saved {
  file: string
  revision: string
  id: string
  version?: string
}
const contentsOf = (folder: string) =>
  readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name))
    .toSorted()
    .map((path) => [path, readFileSync(path, 'base64')])

it('anlegen, speichern, veröffentlichen, wiederherstellen, umbenennen, archivieren, löschen, ohne ein Fenster', async () => {
  const [folder, foreign] = [project(), project()]
  const { ask } = await serveFolders([folder, foreign])
  const before = contentsOf(foreign)
  const said = async (verb: string, input: object) => {
    const answer = await ask(folder, ['workflows', verb, JSON.stringify(input)], foreign)
    expect(answer, verb).toMatchObject({ ok: true })
    return answer.result as unknown as Saved
  }
  const at = ({ file, revision }: Saved) => ({ file, revision })
  const library = join(folder, '.minimap/workflows')

  const definition = { ...workflow('Prüfen'), id: 'pruefen' }
  const made = await said('create', { file: 'Pruefen.bpmn', definition })
  const saved = await said('save', { ...at(made), definition: { ...definition, name: 'Prüfen 2' } })
  const version = await said('publish', { ...at(saved), version: '1' })
  expect(version).toMatchObject({ id: 'pruefen', version: '1' })
  const frozen = readFileSync(join(library, version.file))

  const again = await ask(folder, ['workflows', 'publish', JSON.stringify({ ...at(saved), version: '1' })])
  expect(again).toMatchObject({ ok: false, reason: 'exists' })
  const back = await said('restore', { ...at(version), next: 'Wieder.bpmn', id: 'wieder' })
  const copy = await said('copy', { ...at(saved), next: 'Kopie.bpmn', id: 'kopie' })
  const renamed = await said('rename', { ...at(copy), next: 'Anders.bpmn' })
  await said('archive', { ...at(renamed), archived: true })
  await said('remove', at(back))
  const { text } = (await said('export-file', { ...at(saved), personal: false, format: 'package' })) as never as {
    text: string
  }
  await said('import-draft', { text, file: 'Neu.bpmn', id: 'neu', mappings: [] })

  expect(readdirSync(library).toSorted()).toEqual(['Anders.bpmn', 'Neu.bpmn', 'Pruefen.bpmn', version.file].toSorted())
  expect(readFileSync(join(library, version.file)).equals(frozen)).toBe(true)
  expect(contentsOf(foreign)).toEqual(before)
  expect(started.order).not.toContain('fenster.start')
}, 30_000)

it('mit „Sehen“ legt niemand etwas an', async () => {
  const folder = project()
  const { ask } = await serveFolders([folder], { level: 'see' })
  const input = { file: 'Neu.bpmn', definition: { ...workflow('Neu'), id: 'neu' } }
  expect(await ask(folder, ['workflows', 'create', JSON.stringify(input)])).toMatchObject({ reason: 'access-pending' })
  expect(existsSync(join(folder, '.minimap/workflows'))).toBe(false)
}, 20_000)
