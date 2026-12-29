/** Ein harter Abbruch verliert nichts, was schon gesichert war (remote-control/313, kritisch). */
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtemp, readFile, rm, stat, truncate } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { bundleWorker } from '@tests/fakes/worker-bundle'
import { historyIn } from './native-history-crash-fixture'
import { lastTexts } from './native-history.testutil'

let root: string
let worker: string
beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'minimap-verlauf-abbruch-'))
  worker = join(root, 'fixture.mjs')
  await bundleWorker(new URL('./native-history-crash-fixture.ts', import.meta.url), worker)
})
afterAll(() => rm(root, { recursive: true, force: true }))

/** Beendet den Prozess hart, sobald er so viele Sicherungen bestätigt hat; gibt die letzte bestätigte zurück. */
async function killAfter(folder: string, count: number): Promise<number> {
  const code = 'const { stream } = await import(process.argv[1]); stream(process.argv[2])'
  const args = ['--input-type=module', '--eval', code, pathToFileURL(worker).href, folder]
  const child = spawn(process.execPath, args, { stdio: ['ignore', 'pipe', 'inherit'], windowsHide: true })
  let output = ''
  child.stdout.setEncoding('utf8').on('data', (part: string) => {
    output += part
    if (output.split('\n').length > count) child.kill('SIGKILL')
  })
  await once(child, 'close')
  return Number(output.split('\n').at(-2))
}

it.each([1, 4, 5, 6, 23, 60])('hat nach einem Abbruch ab Sicherung %s jedes bestätigte Textstück', async (count) => {
  const folder = join(root, `lauf-${count}`)
  const confirmed = await killAfter(folder, count)
  expect(confirmed).toBeGreaterThanOrEqual(count)
  const read = historyIn(folder).load()
  if ('reason' in read) throw Error(read.reason)
  const seen = read.value.flatMap((entry) => lastTexts(entry).slice(1).map(Number)).toSorted((a, b) => a - b)
  // Höchstens die eine Sicherung mehr, deren Bestätigung nicht mehr ankam.
  expect(seen.length).toBeGreaterThanOrEqual(confirmed)
  expect(seen).toEqual(Array.from(seen, (_, index) => index + 1))
})

it('startet nach einem halb geschriebenen Ende mit der großen Datei und sichert danach wieder', async () => {
  const folder = join(root, 'halb')
  await killAfter(folder, 23)
  const tail = join(folder, 'native-sessions-tail.json')
  await truncate(tail, Math.floor((await stat(tail)).size / 2))
  const history = historyIn(folder)
  const read = history.load()
  if ('reason' in read) throw Error(read.reason)
  expect(read.value.flatMap((entry) => lastTexts(entry).slice(1)).length).toBeGreaterThanOrEqual(20)
  expect(history.replace(read.value, new Set(read.value))).toEqual({ value: true })
  expect(historyIn(folder).load()).toEqual(read)
  expect(JSON.parse(await readFile(tail, 'utf8'))).toMatchObject({ entries: [] })
})
