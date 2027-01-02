/**
 * Passt eine große Datei nicht mehr ganz auf die Platte, bleibt die vorige (remote-control/375, kritisch). Ein Limit für
 * die Dateigröße wirkt wie eine fast volle Platte: Das System schreibt einen Teil und nennt zuerst keinen Fehler.
 */
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { bundleWorker } from '@tests/fakes/worker-bundle'
import { chatFilesIn } from './chat-files.testutil'

const SIZE = 12 * 1024 * 1024
let root: string
let worker: string
beforeAll(async () => {
  root = mkdtempSync(join(tmpdir(), 'minimap-volle-platte-'))
  worker = join(root, 'fixture.mjs')
  await bundleWorker(new URL('./chat-files-full-disk.testutil.ts', import.meta.url), worker)
})
afterAll(() => rmSync(root, { recursive: true, force: true }))

/** `limit`: Blöcke zu 512 oder 1024 Bytes, je nach Shell; in beiden Fällen weniger als die Datei. */
function write(folder: string, limit: string): unknown {
  const code =
    'const { writeBig } = await import(process.argv[1]); await writeBig(process.argv[2], Number(process.argv[3]))'
  const args = ['--input-type=module', '--eval', code, pathToFileURL(worker).href, folder, String(SIZE)]
  const script = `ulimit -f ${limit}; exec "$0" "$@"`
  const { stdout } = spawnSync('sh', ['-c', script, process.execPath, ...args], { encoding: 'utf8' })
  return JSON.parse(stdout)
}

it.skipIf(process.platform === 'win32')('ersetzt eine heile Datei nie durch eine halbe', () => {
  const folder = join(root, 'profil')
  const chats = join(folder, 'native-chats')
  mkdirSync(chats, { recursive: true })
  writeFileSync(join(chats, 'chat.json'), 'heil')
  expect(write(folder, '6000')).toEqual({ reason: 'storage' })
  expect(readFileSync(join(chats, 'chat.json'), 'utf8')).toBe('heil')
  expect(readdirSync(chats)).toEqual(['chat.json'])
  expect(write(folder, 'unlimited')).toEqual({ value: true })
  expect(readFileSync(join(chats, 'chat.json'))).toHaveLength(SIZE)
})

it('räumt nur eigene Entwürfe auf', () => {
  const folder = join(root, 'entwuerfe')
  const chats = join(folder, 'native-chats')
  mkdirSync(chats, { recursive: true })
  const own = [`${'a'.repeat(40)}.json.neu`, `${'a'.repeat(40)}.json.spaeter.neu`, 'stand.json.neu']
  for (const name of [...own, 'notiz.neu']) writeFileSync(join(chats, name), '')
  expect(chatFilesIn(folder).names()).toEqual({ value: [] })
  expect(readdirSync(chats)).toEqual(['notiz.neu'])
})
