import { mkdtemp, rm, writeFile, readFile, mkdir, stat, realpath } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, afterEach, expect, it } from 'vitest'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import { defaultImportOptions, type ImportRun } from '@src/shared/outside-import'
import { createImportStore } from '@src/main/adapters/sqlite/import-store'
import { outsideStamp } from '@src/main/adapters/node-files/outside-paths'
import type { ImportStore } from '@src/main/ports/import-store'

let root: string, env: AbsolutePath, source: string, target: string, store: ImportStore
const signal = new AbortController().signal
beforeEach(async () => {
  root = await realpath(await mkdtemp(join(tmpdir(), 'imports-')))
  env = absolutePath(join(root, 'ziel'))
  source = join(root, 'quelle')
  target = join(env, 'datei')
  await mkdir(env)
  await writeFile(source, 'neu')
  store = createImportStore(join(root, 'profil'))
})
afterEach(async () => {
  store.dispose()
  await rm(root, { recursive: true, force: true })
})

async function plan(): Promise<ImportRun> {
  return {
    id: 'r',
    started: 1,
    sources: [source],
    options: defaultImportOptions(),
    status: 'running',
    items: [
      {
        source,
        target: 'datei',
        size: 3,
        sourceStamp: outsideStamp(await stat(source)),
        targetStamp: await stat(target).then(outsideStamp, () => ''),
        directory: false,
        sensitive: false,
        conflict: 'none',
        git: 'unknown',
        status: 'pending'
      }
    ]
  }
}

it('kopiert eine neue Datei und merkt sich ihren Stand', async () => {
  expect(await store.execute(env, await plan(), signal)).toEqual({ value: true })
  expect(await readFile(target, 'utf8')).toBe('neu')
  expect(await store.state(env)).toMatchObject({
    value: { runs: [{ status: 'complete', items: [{ status: 'copied', written: outsideStamp(await stat(target)) }] }] }
  })
})

it('erkennt eine verspätete Änderung und überspringt fremde Inhalte', async () => {
  const run = await plan()
  await writeFile(target, 'fremd')
  await store.execute(env, run, signal)
  expect(await store.state(env)).toMatchObject({
    value: { runs: [{ status: 'partial', items: [{ reason: 'changed' }] }] }
  })
  expect(await readFile(target, 'utf8')).toBe('fremd')
})

it('wartet bei knappem Sicherungsbudget und schützt den alten Inhalt', async () => {
  await writeFile(target, 'alt')
  await store.setBudget(env, 1)
  expect(await store.execute(env, await plan(), signal)).toEqual({ reason: 'budget' })
  expect(await readFile(target, 'utf8')).toBe('alt')
})
