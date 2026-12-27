/** E337: Nur vollständige, eigene Generationen des Geräteprotokolls aus einem Testprofil löschen. */
import {
  link,
  lstat,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rename,
  rm,
  symlink,
  unlink,
  writeFile
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it, onTestFinished, vi } from 'vitest'
import { generation, pruneGenerations } from '@src/main/adapters/device-journal/generations'

const line = '{"v":1}\n'
const name = (number: number) => `device-actions-${String(number).padStart(4, '0')}.jsonl`
async function setup() {
  const folder = await mkdtemp(join(tmpdir(), 'device-generations-'))
  onTestFinished(() => rm(folder, { recursive: true, force: true }))
  const path = (number: number) => join(folder, name(number))
  const add = (number: number, contents = line) => writeFile(path(number), contents)
  const valid = vi.fn(async (file: string) => (await readFile(file, 'utf8')) === line)
  return { folder, path, add, valid }
}

it('behält die höchsten zwanzig Nummern und überspringt danach die Prüfung', async () => {
  const { folder, add, valid, path } = await setup()
  for (let n = 10019; n >= 9998; n--) await add(n)
  expect((await pruneGenerations(folder, valid)).sort()).toEqual([name(9998), name(9999)])
  expect(valid).toHaveBeenCalledTimes(22)
  expect(valid).toHaveBeenCalledWith(path(9998))
  expect(valid).toHaveBeenCalledWith(path(9999))
  expect(await readdir(folder)).toHaveLength(20)
  expect(await pruneGenerations(folder, valid)).toEqual([])
  expect(valid).toHaveBeenCalledTimes(22)
})

it('erhält fremde, abgerissene und neuere Dateien sowie Verweise und Ordner', async () => {
  const { folder, add, valid, path } = await setup()
  const unrelated = [
    'grants-0001.jsonl',
    'device-actions-00001.jsonl',
    'device-actions-1.jsonl',
    name(0),
    name(1) + '.tmp'
  ]
  for (const file of unrelated) await writeFile(join(folder, file), line)
  await add(1)
  await add(2, '{"v":2}\n')
  await add(3, line + '{"v":1')
  await add(4, '')
  await add(5, 'a'.repeat(1_048_577))
  await add(6)
  await link(path(6), path(7))
  await add(8)
  await mkdir(path(9))
  await symlink(path(9), path(10), process.platform === 'win32' ? 'junction' : 'dir')
  const before = await readdir(folder)
  expect(await pruneGenerations(folder, valid, 1)).toEqual([name(1)])
  expect((await readdir(folder)).sort()).toEqual(before.filter((file) => file !== name(1)).sort())
  expect((await lstat(path(10))).isSymbolicLink()).toBe(true)
  expect(valid).toHaveBeenCalledTimes(4)
})

it('lässt eine ausgetauschte oder verlängerte Datei stehen und verträgt gleichzeitiges Aufräumen', async () => {
  const { folder, add, path } = await setup()
  for (let n = 1; n <= 5; n++) await add(n)
  const removed = await pruneGenerations(
    folder,
    async (file) => {
      if (file === path(1)) await unlink(file)
      if (file === path(2)) await writeFile(file, line + '{"v":2}\n')
      if (file === path(3)) {
        await rename(file, join(folder, 'original'))
        await add(3, '{"v":2}\n')
      }
      return true
    },
    1
  )
  expect(removed).toEqual([name(4)])
  expect(await readFile(path(2), 'utf8')).toBe(line + '{"v":2}\n')
  expect(await readFile(path(3), 'utf8')).toBe('{"v":2}\n')
  expect(await readFile(path(5), 'utf8')).toBe(line)
})

it('folgt weder einem Verweis auf das Profil noch benötigt es einen vorhandenen Ordner', async () => {
  const { folder, add, valid } = await setup()
  const alias = join(folder, 'alias')
  expect(await pruneGenerations(alias, valid, 1)).toEqual([])
  await add(1)
  await add(2)
  await symlink(folder, alias, process.platform === 'win32' ? 'junction' : 'dir')
  expect(await pruneGenerations(alias, valid, 1)).toEqual([])
  expect(valid).not.toHaveBeenCalled()
})

it('zählt nur kanonische positive sichere Nummern bis einschließlich 16 Stellen', () => {
  for (const n of [1, 9999, 10000, 1_000_000_000, Number.MAX_SAFE_INTEGER]) expect(generation(name(n))).toBe(n)
  for (const file of [
    name(0),
    name(Number.MAX_SAFE_INTEGER + 1),
    'device-actions-00001.jsonl',
    'device-actions-0123456789.jsonl',
    'device-actions-9999999999999999.jsonl',
    'device-actions-1.jsonl'
  ])
    expect(generation(file)).toBe(0)
})

it('lässt zwanzig neuere unbekannte oder abgerissene Generationen nicht die einzige lesbare verdrängen', async () => {
  const { folder, add, path, valid } = await setup()
  await add(1)
  for (let n = 2; n <= 21; n++) await add(n, n % 2 ? '{"v":2}\n' : line + '{"v":1')
  expect(await pruneGenerations(folder, valid)).toEqual([])
  expect(await readFile(path(1), 'utf8')).toBe(line)
  expect(await readdir(folder)).toHaveLength(21)
})

it('zählt eine während der Prüfung ersetzte jüngere Datei nicht als gültige Generation', async () => {
  const { folder, add, path } = await setup()
  await add(1)
  await add(Number.MAX_SAFE_INTEGER)
  expect(
    await pruneGenerations(
      folder,
      async (file) => {
        if (file === path(Number.MAX_SAFE_INTEGER)) await writeFile(file, line + '{"v":2}\n')
        return true
      },
      1
    )
  ).toEqual([])
  expect(await readFile(path(1), 'utf8')).toBe(line)
})
