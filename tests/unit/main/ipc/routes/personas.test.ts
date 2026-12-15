import { mkdtemp, realpath, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import { personas } from '@src/shared/contract/personas'
import { fakePage } from '@tests/fakes/page'
import { allRoutes } from './all-routes'

const page = fakePage(7)
const id = 'c605ff90-37ae-4d33-b2c8-4086c984fe07'
const second = 'c605ff90-37ae-4d33-b2c8-4086c984fe08'
const profile = { id, name: 'Mira', role: 'Einkauf', goal: 'Zählen', conditions: 'Lärm' }
let environment: AbsolutePath
let folder: string

beforeEach(async () => {
  environment = absolutePath(await realpath(await mkdtemp(join(tmpdir(), 'minimap-personas-'))))
  folder = join(environment, '.minimap', 'studio', 'personas')
})
afterEach(async () => {
  await rm(environment, { recursive: true, force: true })
})

function setup() {
  const { call } = allRoutes({
    files: environmentFiles,
    registry: { environmentOf: () => ({ name: 'Test', path: environment }) }
  })
  return {
    list: () => call(personas.list, { environment }, page),
    save: (value = profile, version?: string) =>
      call(personas.save, { environment, profile: value, version: version ?? null }, page)
  }
}

it('legt Profile exklusiv an und liest gleichnamige Personas in einem zweiten Profil', async () => {
  const { list, save } = setup()
  expect(await list()).toEqual({ items: [], problems: [] })
  const first = await save()
  expect(await save()).toEqual({ reason: 'exists' })
  const other = await save({ ...profile, id: second })
  expect(await setup().list()).toEqual({ items: [first, other], problems: [] })
  expect(JSON.parse(await readFile(join(folder, id + '.json'), 'utf8'))).toEqual({ schema: 1, ...profile })
})

it('erhält bei Umbenennung die ID und schützt fremde Änderungen', async () => {
  const { save } = setup()
  const first = await save()
  if ('reason' in first) throw new Error('Anlegen fehlgeschlagen')
  const renamed = await save({ ...profile, name: 'Jan' }, first.version)
  expect(renamed).toMatchObject({ profile: { id, name: 'Jan' } })
  expect(await save(profile, first.version)).toEqual({ reason: 'changed' })
  expect(await setup().list()).toEqual({ items: [renamed], problems: [] })
})

it('meldet defekte, neuere und vertauschte Dateien einzeln und schreibt sie nicht um', async () => {
  const { save, list } = setup()
  const good = await save()
  for (const text of [
    '{',
    JSON.stringify({ ...profile, id: second, schema: 2 }),
    JSON.stringify({ ...profile, schema: 1 })
  ]) {
    const path = join(folder, second + '.json')
    await writeFile(path, text)
    expect(await list()).toEqual({ items: [good], problems: [second + '.json'] })
    expect(await readFile(path, 'utf8')).toBe(text)
  }
})

it('verweigert den Zugriff bei abweichendem Ordner', async () => {
  const { call } = allRoutes({ files: environmentFiles, registry: { environmentOf: () => null } })
  expect(await call(personas.list, { environment }, page)).toEqual({ reason: 'unavailable' })
})
