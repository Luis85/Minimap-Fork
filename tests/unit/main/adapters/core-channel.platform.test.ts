/**
 * Die Leitung vom Kern zur CLI über echte Pipes (agenten-zugriff/32): Zeilen in beide Richtungen, und das Ende der CLI,
 * auch wenn sie hart stirbt. Unter Windows steht im Kern statt `process.stdin` ein Strom, der sofort zu Ende ist, wie
 * Electron ihn dort einsetzt; Electron selbst prüft tests/e2e/eigenschaften/kern-ohne-fenster.e2e.mjs.
 */
import { spawn, type ChildProcess } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest'
import { bundleProgram } from '@scripts/lib/node-sea.mjs'

const windows = process.platform === 'win32'
let root: string
let core: string
const children: ChildProcess[] = []

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'minimap-core-channel-'))
  core = join(root, 'kern.cjs')
  const entry = join(root, 'kern.mjs')
  const channel = JSON.stringify(resolve('src/main/adapters/core-channel.ts'))
  // Schreibt seine PID und sein Ende in Dateien: Stirbt die CLI, liest niemand mehr, was er sagt.
  await writeFile(
    entry,
    `import { writeFileSync } from 'node:fs'
     import { Readable } from 'node:stream'
     import { processCoreChannel } from ${channel}
     if (${windows}) {
       const ended = new Readable()
       ended.push(null)
       Object.defineProperty(process, 'stdin', { get: () => ended })
     }
     const file = process.argv[2]
     const channel = processCoreChannel(process.platform)
     process.stdout.on('error', () => {})
     channel.onLine((line) => channel.say('> ' + line))
     channel.onEnd(() => { writeFileSync(file + '.ende', ''); process.exit() })
     writeFileSync(file, String(process.pid))
     channel.say('bereit')
     setTimeout(() => process.exit(1), 20_000)`
  )
  await bundleProgram(entry, core)
}, 60_000)

afterEach(() => {
  for (const child of children.splice(0)) child.kill('SIGKILL')
})
afterAll(() => rm(root, { recursive: true, force: true, maxRetries: 5 }))

const later = (ms: number) => new Promise((done) => setTimeout(done, ms))

it('trägt Zeilen in beide Richtungen und meldet das Ende erst, wenn die CLI ihre Eingabe schließt', async () => {
  const file = join(root, 'zeilen')
  const child = spawn(process.execPath, [core, file], { stdio: ['pipe', 'pipe', 'inherit'] })
  children.push(child)
  let said = ''
  child.stdout.setEncoding('utf8').on('data', (chunk: string) => void (said += chunk))
  await vi.waitFor(() => expect(said).toBe('bereit\n'), { timeout: 10_000 })
  await later(300)
  expect(existsSync(`${file}.ende`)).toBe(false)
  child.stdin.write('stop\nzwei\n')
  await vi.waitFor(() => expect(said).toBe('bereit\n> stop\n> zwei\n'), { timeout: 5_000 })
  child.stdin.end()
  await vi.waitFor(() => expect(existsSync(`${file}.ende`)).toBe(true), { timeout: 5_000 })
}, 30_000)

it('trägt viele lange Zeilen mit Umlauten zum Kern: ganz und in Folge, auch im Zeichen zerteilt und vor dem ersten Lesen', async () => {
  const child = spawn(process.execPath, [core, join(root, 'viele')], { stdio: ['pipe', 'pipe', 'inherit'] })
  children.push(child)
  let said = ''
  child.stdout.setEncoding('utf8').on('data', (chunk: string) => void (said += chunk))
  // Zusammen etwa 1 MB, weit mehr, als eine Pipe hält; keine Zeile ist länger als 250 Zeichen.
  const lines = Array.from({ length: 2_000 }, (_, at) => `${at} ${'Größe äöüß €'.repeat(30)}`.slice(0, 250))
  const bytes = Buffer.from(`${lines.join('\n')}\n`)
  for (let at = 0; at < bytes.length; at += 8_191) child.stdin.write(bytes.subarray(at, at + 8_191))
  const expected = `bereit\n${lines.map((line) => `> ${line}\n`).join('')}`
  await vi.waitFor(() => expect(said.length).toBe(expected.length), { timeout: 15_000 })
  expect(said === expected).toBe(true)
}, 30_000)

it('merkt das Ende der CLI auch, wenn sie hart stirbt', async () => {
  const file = join(root, 'hart')
  const cli = `require('node:child_process').spawn(process.execPath, ${JSON.stringify([core, file])}, { detached: true, stdio: ['pipe', 'pipe', 'pipe'] })`
  const child = spawn(process.execPath, ['-e', cli], { stdio: 'ignore' })
  children.push(child)
  await vi.waitFor(async () => expect(await readFile(file, 'utf8')).toMatch(/^\d+$/), { timeout: 10_000 })
  await later(300)
  expect(existsSync(`${file}.ende`)).toBe(false)
  child.kill('SIGKILL')
  await vi.waitFor(() => expect(existsSync(`${file}.ende`)).toBe(true), { timeout: 5_000 })
}, 30_000)

it('hält die CLI ohne Pipe an der Eingabe für fort, statt zu werfen', async () => {
  const file = join(root, 'ohne')
  children.push(spawn(process.execPath, [core, file], { stdio: 'ignore' }))
  await vi.waitFor(() => expect(existsSync(`${file}.ende`)).toBe(true), { timeout: 10_000 })
}, 30_000)
