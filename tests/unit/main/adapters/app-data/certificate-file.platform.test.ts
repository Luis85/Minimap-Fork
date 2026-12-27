// Die Datei mit dem Fingerabdruck des bekannten Zertifikats auf der echten Platte (agenten-zugriff/63): Form, Rechte und
// was mit einer kaputten oder neueren Datei geschieht.
import { mkdir, mkdtemp, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { nodeCertificateFile } from '@src/main/adapters/app-data/certificate-file'
import { certificateFileConformance, fingerprintOf } from '@tests/devices/certificate-conformance'
import { windowsAccess } from '@tests/support/windows-access'

let root: string
let folder: string
let file: string
const open = () => nodeCertificateFile(file)
const fingerprint = fingerprintOf('AB')

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'minimap-certificate-file-'))
  folder = join(root, 'agent-api')
  file = join(folder, 'remote-certificate.json')
})
afterEach(async () => {
  await rm(root, { recursive: true, force: true })
})

certificateFileConformance('nodeCertificateFile', open)

it('schreibt Fassung und Fingerabdruck als JSON', async () => {
  await open().write(fingerprint)
  expect(JSON.parse(await readFile(file, 'utf8'))).toEqual({ version: 1, fingerprint })
})

it.each([
  ['kein JSON', '{'],
  ['falsche Form', '[]'],
  ['ohne Fingerabdruck', '{"version":1}'],
  ['ein halber Fingerabdruck', '{"version":1,"fingerprint":"AB:AB"}'],
  ['ein halbes angekündigtes', '{"version":1,"pending":"AB:AB"}']
])('%s ist nicht „kein Fingerabdruck“; beim Schreiben bleibt der Inhalt als Sicherung', async (_name, text) => {
  await mkdir(folder)
  await writeFile(file, text)
  expect(await open().read()).toEqual({ reason: 'broken' })
  expect(await open().write(fingerprint)).toEqual({ ok: true })
  expect(await open().read()).toEqual({ fingerprint })
  const backup = (await readdir(folder)).find((name) => name.startsWith('remote-certificate.json.corrupt-'))
  expect(await readFile(join(folder, backup ?? ''), 'utf8')).toBe(text)
})

it('eine Datei neuerer Fassung und eine, die sich nicht lesen lässt, bleiben stehen (A28)', async () => {
  const text = JSON.stringify({ version: 2, fingerprint })
  await mkdir(folder)
  await writeFile(file, text)
  expect(await open().read()).toEqual({ reason: 'unreadable' })
  expect(await open().write(fingerprintOf('CD'))).toEqual({ reason: 'write-failed' })
  expect(await readFile(file, 'utf8')).toBe(text)
  await rm(file)
  await mkdir(file)
  expect(await open().read()).toEqual({ reason: 'unreadable' })
  expect(await open().write(fingerprint)).toEqual({ reason: 'write-failed', code: expect.stringMatching(/^E[A-Z]+$/) })
})

it.skipIf(process.platform === 'win32')('Datei 0600 im Ordner 0700', async () => {
  await open().write(fingerprint)
  expect([(await stat(file)).mode & 0o777, (await stat(folder)).mode & 0o777]).toEqual([0o600, 0o700])
})

it.runIf(process.platform === 'win32')('erbt die Zugriffsliste, ohne „Jeder“ und ohne „Benutzer“', async () => {
  await open().write(fingerprint)
  const { rows, open: others } = await windowsAccess(file)
  expect(rows).not.toEqual([])
  expect(others).toEqual([])
})
