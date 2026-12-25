/**
 * Die Sperre der Akten (`scripts/lib/record-file.mjs`, native-pull-requests/30): Eine verwaiste hält niemanden dauerhaft
 * auf, und wer sie übernimmt, schreibt danach allein.
 */
import { spawnSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { chmodSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { statSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Refused, withRecordLock } from '../../../scripts/lib/record-file.mjs'
import { start } from './pr-record-eingriff.testutil'

vi.setConfig({ testTimeout: 60_000 })
let folder = ''
let file = ''
beforeEach(() => {
  folder = join(mkdtempSync(join(tmpdir(), 'minimap-akte-sperre-')), 'pull-requests')
  mkdirSync(folder)
  file = join(folder, 'a.md')
  writeFileSync(file, 'alt')
})
afterEach(() => rmSync(join(folder, '..'), { recursive: true, force: true, maxRetries: 5 }))

const names = () => readdirSync(folder)
const text = () => readFileSync(file, 'utf8')
const change = (next: string) =>
  withRecordLock(folder, (write) => write({ file, text: next, before: readFileSync(file) }))
/** Die Sperre, die gerade gilt; ihr Name nennt Zeit, Prozess und den Ort seiner Nummer. */
const held = () => withRecordLock(folder, () => names().find((name) => name.startsWith('.sperre-'))!)
const deadPid = () => spawnSync(process.execPath, ['-e', '']).pid
const claim = (at: number, pid: number, place: string) => {
  const name = `.sperre-${at}-${pid}-${place}-${randomUUID()}.log`
  writeFileSync(join(folder, name), '')
  return name
}
const place = () => held().split('-')[3]!

describe('eine verwaiste Sperre', () => {
  it.each([
    ['ihr Prozess lebt nicht mehr', () => claim(Date.now(), deadPid(), place())],
    ['ihr Prozess scheint zu leben, aber sie ist zu alt', () => claim(Date.now() - 180_000, process.ppid, place())],
    ['sie stammt von einem anderen Rechner und ist zu alt', () => claim(Date.now() - 180_000, 1, '00000000')],
    ['ihre Uhr ging weit vor', () => claim(Date.now() + 86_400_000, process.ppid, place())]
  ])('hält den nächsten Aufruf nicht auf, und er räumt sie weg: %s', (_name, orphan) => {
    orphan()
    writeFileSync(join(folder, `.akte-${randomUUID()}.log`), 'halb')
    writeFileSync(join(folder, 'notizen.log'), 'bleibt')
    const before = Date.now()
    change('neu')
    expect(Date.now() - before).toBeLessThan(5000)
    expect(names()).toEqual(['a.md', 'notizen.log'])
    expect(text()).toBe('neu')
  })

  it('übernehmen viele zugleich, und keiner überschreibt den anderen', async () => {
    const script = join(folder, '..', 'zaehlen.mjs')
    const lib = pathToFileURL(join(process.cwd(), 'scripts/lib/record-file.mjs')).href
    writeFileSync(
      script,
      `import { readFileSync, writeFileSync } from 'node:fs'
      const { withRecordLock } = await import(${JSON.stringify(lib)})
      const [folder, file, orphan] = process.argv.slice(2)
      for (let i = 0; i < 25; i++) {
        if (i % 3 === 0) writeFileSync(folder + '/' + orphan.replace('UUID', crypto.randomUUID()), '')
        withRecordLock(folder, (write) => {
          const before = readFileSync(file)
          write({ file, text: String(Number(before) + 1), before })
        })
      }`
    )
    writeFileSync(file, '0')
    const orphan = `.sperre-${Date.now()}-${deadPid()}-${place()}-UUID.log`
    const rans = await Promise.all(Array.from({ length: 6 }, () => start(script, [folder, file, orphan]).ran))
    expect(rans.map((ran) => ran.stderr).join('')).toBe('')
    expect(text()).toBe('150')
    change('neu')
    expect(names()).toEqual(['a.md'])
  })
})

it('wartet auf einen anderen Aufruf, solange dessen Sperre gilt', async () => {
  const hers = claim(Date.now(), process.ppid, place())
  const lib = pathToFileURL(join(process.cwd(), 'scripts/lib/record-file.mjs')).href
  const script = join(folder, '..', 'warten.mjs')
  writeFileSync(
    script,
    `const { withRecordLock } = await import(${JSON.stringify(lib)})
    withRecordLock(${JSON.stringify(folder)}, () => process.stdout.write('dran'))`
  )
  const other = start(script, [])
  await new Promise((done) => setTimeout(done, 800))
  expect(other.exited()).toBe(false)
  rmSync(join(folder, hers))
  expect(await other.ran).toMatchObject({ status: 0, stdout: 'dran' })
})

it('schreibt nicht mehr, wenn ein anderer Aufruf die Sperre für verwaist hielt', () => {
  const late = () =>
    withRecordLock(folder, (write) => {
      const before = readFileSync(file)
      for (const name of names()) if (name.startsWith('.sperre-')) rmSync(join(folder, name))
      write({ file, text: 'zu spät', before })
    })
  expect(late).toThrow(Refused)
  expect(late).toThrow(`${file}: Ein anderer Aufruf hat die Sperre übernommen`)
  expect(text()).toBe('alt')
  expect(names()).toEqual(['a.md'])
})

it('nennt Datei und Grund, wenn sich der Ordner nicht sperren lässt', () => {
  rmSync(folder, { recursive: true })
  expect(() => change('neu')).toThrow(Refused)
  expect(() => change('neu')).toThrow(`${folder}: Nicht geschrieben (ENOENT)`)
})

describe.skipIf(process.platform === 'win32')('die Datei selbst', () => {
  it('behält ihre Rechte', () => {
    chmodSync(file, 0o640)
    change('neu')
    expect(statSync(file).mode & 0o777).toBe(0o640)
  })

  it('bleibt ein Verweis, und sein Ziel bekommt den neuen Stand', () => {
    const target = join(folder, '..', 'ziel.md')
    writeFileSync(target, 'alt')
    rmSync(file)
    symlinkSync(target, file)
    change('neu')
    expect(lstatSync(file).isSymbolicLink()).toBe(true)
    expect(readFileSync(target, 'utf8')).toBe('neu')
    expect(existsSync(file)).toBe(true)
  })
})
