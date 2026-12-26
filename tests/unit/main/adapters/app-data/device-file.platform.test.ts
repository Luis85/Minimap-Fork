// Die Datei der gekoppelten Geräte auf der echten Platte (agenten-zugriff/59): Form, Rechte, was mit einer kaputten oder
// neueren Datei geschieht, und der Umzug des Bestands aus dem Ordner des Kontos.
import { execFile } from 'node:child_process'
import { mkdir, mkdtemp, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { nodeDeviceFile } from '@src/main/adapters/app-data/device-file'
import { sha256OfText } from '@src/main/adapters/node-hash'
import { deviceFileConformance, storedDevice } from '@tests/devices/conformance'
import { deviceStock } from '@tests/support/device-stock'

let root: string
let file: string
let old: string
const open = () => nodeDeviceFile(file, old)
const names = () => readdir(join(root, 'agent-api'))

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'minimap-device-file-'))
  file = join(root, 'agent-api', 'devices.json')
  old = join(root, 'konto', 'alt.json')
  await mkdir(join(root, 'konto'))
})
afterEach(async () => {
  await rm(root, { recursive: true, force: true })
})

deviceFileConformance('nodeDeviceFile', open)

describe('Datei der Geräte', () => {
  it('schreibt Fassung und Einträge als JSON', async () => {
    const device = storedDevice()
    await open().write([device])
    expect(JSON.parse(await readFile(file, 'utf8'))).toEqual({ version: 1, devices: [device] })
  })

  it('lässt einen ungültigen Eintrag weg: Er ist kein Gerät', async () => {
    const [good, wrong] = [storedDevice(), storedDevice()]
    await mkdir(join(root, 'agent-api'))
    const broken = [{ ...wrong, hash: 'kurz' }, { ...wrong, control: 'ja' }, { ...wrong, until: 1.5 }, null]
    await writeFile(file, JSON.stringify({ version: 1, devices: [good, ...broken] }))
    expect(await open().read()).toEqual([good])
  })

  it.each([
    ['kein JSON', '{'],
    ['falsche Form', '[]'],
    ['ohne Liste', '{"version":1}']
  ])('%s: Kein Gerät ist gekoppelt, und beim Schreiben bleibt der alte Inhalt als Sicherung', async (_name, text) => {
    await mkdir(join(root, 'agent-api'))
    await writeFile(file, text)
    expect(await open().read()).toEqual({ reason: 'unreadable' })
    const { devices } = deviceStock({ file: open() as never })
    await devices.start()
    expect([devices.any(), devices.list()]).toEqual([false, []])
    expect(devices.notices()).toEqual([{ kind: 'unreadable' }])

    const device = storedDevice()
    expect(await open().write([device])).toEqual({ ok: true })
    expect(await open().read()).toEqual([device])
    const backup = (await names()).find((name) => name.startsWith('devices.json.corrupt-'))
    expect(await readFile(join(root, 'agent-api', backup ?? ''), 'utf8')).toBe(text)
  })

  it('eine Datei neuerer Fassung gilt nicht und wird nie überschrieben', async () => {
    const text = JSON.stringify({ version: 2, devices: [storedDevice()] })
    await mkdir(join(root, 'agent-api'))
    await writeFile(file, text)
    expect(await open().read()).toEqual({ reason: 'unreadable' })
    expect(await open().write([])).toEqual({ reason: 'write-failed' })
    expect(await readFile(file, 'utf8')).toBe(text)
  })
})

describe('Rechte (A26)', () => {
  it.skipIf(process.platform === 'win32')('Datei 0600 im Ordner 0700, auch nach dem Ersetzen', async () => {
    await open().write([storedDevice()])
    const mode = async (path: string) => (await stat(path)).mode & 0o777
    expect([await mode(file), await mode(join(root, 'agent-api'))]).toEqual([0o600, 0o700])
    await writeFile(old, '[]')
    await open().moveOld()
    for (const name of await names()) expect(await mode(join(root, 'agent-api', name)), name).toBe(0o600)
  })

  it.runIf(process.platform === 'win32')('erbt die Zugriffsliste, ohne „Jeder“ und ohne „Benutzer“', async () => {
    await open().write([storedDevice()])
    const script =
      '(Get-Acl -LiteralPath $env:MINIMAP_TEST_FILE).Access | ForEach-Object { ' +
      '"$($_.IsInherited) $($_.IdentityReference.Translate([Security.Principal.SecurityIdentifier]).Value)" }'
    const env = { ...process.env, MINIMAP_TEST_FILE: file }
    const { stdout } = await promisify(execFile)('powershell.exe', ['-NoProfile', '-Command', script], { env })
    const rows = stdout.trim().split(/\r?\n/)
    expect(rows).not.toEqual([''])
    // Kennungen statt Namen, die je Sprache anders heißen: „Jeder“, „Authentifizierte Benutzer“, „Benutzer“.
    for (const everyone of ['S-1-1-0', 'S-1-5-11', 'S-1-5-32-545'])
      expect(rows.filter((row) => row.endsWith(` ${everyone}`))).toEqual([])
    expect(rows.filter((row) => !row.startsWith('True '))).toEqual([])
  })
})

describe('Umzug aus dem Ordner des Kontos (E187, A28)', () => {
  const until = Date.now() + 86_400_000
  const before = { hash: sha256OfText('altes Token'), until }
  const both = [
    ['ein Gerät ohne Kennung', JSON.stringify(before)],
    ['eine Liste', JSON.stringify([{ ...before, id: crypto.randomUUID(), name: 'iPhone', control: true, start: true }])]
  ] as const

  it.each(both)('%s: gesichert, am alten Ort fort, und das alte Token gilt nicht', async (_name, text) => {
    await writeFile(old, text)
    const { devices } = deviceStock({ file: open() as never })
    await devices.start()
    expect(devices.recognize('altes Token')).toBeUndefined()
    expect(devices.any()).toBe(false)
    expect(devices.notices()).toEqual([{ kind: 'old-devices' }])
    expect(await readdir(join(root, 'konto'))).toEqual([])
    const [backup, ...others] = await names()
    expect(others).toEqual([])
    expect(await readFile(join(root, 'agent-api', backup!), 'utf8')).toBe(text)
    expect(await open().moveOld()).toBe('earlier')
  })

  it('überschreibt eine Sicherung nie, auch wenn ein älterer Build wieder einen Bestand anlegt', async () => {
    for (const [, text] of both) {
      await writeFile(old, text)
      expect(await open().moveOld()).toBe('now')
    }
    // Derselbe Inhalt noch einmal legt keine dritte an.
    await writeFile(old, both[0][1])
    expect(await open().moveOld()).toBe('now')
    expect(await names()).toHaveLength(2)
  })

  it('lässt die alte Datei stehen, solange sie sich nicht sichern lässt', async () => {
    await writeFile(old, both[0][1])
    await writeFile(join(root, 'agent-api'), 'kein Ordner')
    expect(await open().moveOld()).toBe('failed')
    expect(await readFile(old, 'utf8')).toBe(both[0][1])
  })
})
