/** Was mit der Datei einer Akte geschieht, wenn `scripts/lib/record-file.mjs` sie ersetzt: auf dem echten System. */
import { execFileSync, spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { chmodSync, existsSync, lstatSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs'
import { symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { processAlive } from '../../../scripts/lib/file-lock.mjs'
import { withRecordLock } from '../../../scripts/lib/record-file.mjs'
import { RECORD_SCRIPT, contents, recordFolder, start } from './pr-record-eingriff.testutil'

let folder = ''
let file = ''
beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'minimap-akte-datei-'))
  file = join(folder, 'a.md')
  writeFileSync(file, 'alt')
})
afterEach(() => rmSync(folder, { recursive: true, force: true, maxRetries: 5 }))

const change = (text: string, to = file) =>
  withRecordLock(folder, (write) => write({ file: to, from: file, text, before: readFileSync(file) }))

it('ersetzt sie, auch unter neuem Namen, und lässt keine Hilfsdatei zurück', () => {
  change('neu')
  expect(readFileSync(file, 'utf8')).toBe('neu')
  change('neuer', join(folder, 'b.md'))
  expect(readdirSync(folder)).toEqual(['b.md'])
  expect(readFileSync(join(folder, 'b.md'), 'utf8')).toBe('neuer')
})

describe.skipIf(process.platform === 'win32')('mit Rechten und Verweisen', () => {
  it('behält ihre Rechte', () => {
    chmodSync(file, 0o640)
    change('neu')
    expect(statSync(file).mode & 0o777).toBe(0o640)
  })

  it('bleibt ein Verweis, und sein Ziel bekommt den neuen Stand', () => {
    const target = join(folder, 'ziel.txt')
    writeFileSync(target, 'alt')
    rmSync(file)
    symlinkSync(target, file)
    change('neu')
    expect(lstatSync(file).isSymbolicLink()).toBe(true)
    expect(readFileSync(target, 'utf8')).toBe('neu')
  })
})

describe.skipIf(process.platform !== 'linux')('neben einem beendeten Prozess, den niemand abgeholt hat', () => {
  /** Startet eine Shell, die ein Kind startet und sich dann durch `sleep` ersetzt: Das holt niemanden ab. */
  async function parentOf(child: string) {
    const parent = spawn('sh', ['-c', `${child} & echo $!; exec sleep 60`], { stdio: ['ignore', 'pipe', 'ignore'] })
    const [pid] = (await once(parent.stdout, 'data')) as [Buffer]
    return { pid: Number(pid), end: () => parent.kill('SIGKILL') }
  }
  const stateOf = (pid: number) => /\) (\w) [-\d ]+\s*$/.exec(readFileSync(`/proc/${pid}/stat`, 'utf8'))?.[1]
  /** Die Sperre, wie sie `pid` an dieser Stelle hielte. */
  function claim(pid: number) {
    const own = withRecordLock(folder, () => readdirSync(folder).find((name) => name.startsWith('.sperre-'))!)
    writeFileSync(join(folder, `.sperre-${Date.now()}-${pid}-${own.split('-')[3]!}-${randomUUID()}.log`), '')
  }

  it('gilt seine Sperre als verwaist', async () => {
    const { pid, end } = await parentOf('sleep 60')
    try {
      claim(pid)
      process.kill(pid, 'SIGKILL')
      while (stateOf(pid) !== 'Z') await new Promise((done) => setTimeout(done, 5))
      expect(processAlive(pid)).toBe(false)
      const before = Date.now()
      change('neu')
      expect(Date.now() - before).toBeLessThan(5000)
      expect(readdirSync(folder)).toEqual(['a.md'])
    } finally {
      end()
    }
  }, 60_000)

  it('gilt ein angehaltener oder schlafender weiter als lebend, auch wenn sein Name wie ein beendeter aussieht', async () => {
    const tricky = join(folder, 'a) Z ')
    symlinkSync(execFileSync('sh', ['-c', 'command -v sleep'], { encoding: 'utf8' }).trim(), tricky)
    const { pid, end } = await parentOf(`'${tricky}' 60`)
    try {
      expect(processAlive(pid)).toBe(true)
      process.kill(pid, 'SIGSTOP')
      while (stateOf(pid) !== 'T') await new Promise((done) => setTimeout(done, 5))
      expect(processAlive(pid)).toBe(true)
    } finally {
      process.kill(pid, 'SIGKILL')
      end()
    }
  })
})

/** Ein zweites Dateisystem, das Linux immer hat; sonst gibt es im Test keines. */
const memory = '/dev/shm'
const elsewhere = existsSync(memory) && statSync(memory).dev !== statSync(tmpdir()).dev

describe.skipIf(!elsewhere)('als Verweis auf ein anderes Dateisystem', () => {
  let far = ''
  let target = ''
  beforeEach(() => {
    far = recordFolder(mkdtempSync(join(memory, 'minimap-akte-fern-')))
    target = join(far, 'ziel.md')
    writeFileSync(target, 'alt')
    rmSync(file)
    symlinkSync(target, file)
  })
  afterEach(() => rmSync(join(far, '..', '..'), { recursive: true, force: true }))

  it('lässt sie sich ändern, auch unter neuem Namen, und bleibt ein Verweis', () => {
    change('neu')
    expect(contents(far)).toEqual({ 'ziel.md': 'neu' })
    change('neuer', join(folder, 'b.md'))
    expect(contents(far)).toEqual({ 'ziel.md': 'neuer' })
    expect(readdirSync(folder)).toEqual(['b.md'])
    expect(lstatSync(join(folder, 'b.md')).isSymbolicLink()).toBe(true)
  })

  it('überschreibt keine fremde Änderung', () => {
    const late = () =>
      withRecordLock(folder, (write) => {
        const before = readFileSync(file)
        writeFileSync(target, 'fremd')
        write({ file, text: 'neu', before })
      })
    expect(late).toThrow(`${file}: Inzwischen geändert`)
    expect(contents(far)).toEqual({ 'ziel.md': 'fremd' })
    expect(readdirSync(folder)).toEqual(['a.md'])
  })

  it('bleibt nach einem Abbruch ganz, und der nächste Aufruf räumt nur die eigene Hilfsdatei weg', async () => {
    const project = join(folder, 'projekt')
    const text = '---\nschema_version: 3\nid: a\ntitle: T\nbranch: a\n---\nText\n'
    writeFileSync(target, text)
    symlinkSync(target, join(recordFolder(project), 'a.md'))
    const args = ['--set', '--id', 'a', '--stage', 'design', '--dir', project]
    for (const plan of [
      { at: 'cut', kill: true },
      { at: 'rename', kill: true }
    ] as const) {
      expect((await start(RECORD_SCRIPT, args, { plan }).ran).status).not.toBe(0)
      expect(readFileSync(target, 'utf8')).toBe(text)
      expect(readdirSync(far)).toHaveLength(2)
      // Die Hilfsdatei eines Aufrufs, der gerade die Akten im Ordner des Ziels schreibt, und die eines dritten Ordners.
      const others = [`.akte-${randomUUID()}.log`, `.akte-01234567-${randomUUID()}.log`]
      for (const name of others) writeFileSync(join(far, name), 'fremd')
      expect(await start(RECORD_SCRIPT, args).ran).toMatchObject({ status: 0, stderr: '' })
      expect(readdirSync(far).sort()).toEqual([...others, 'ziel.md'].sort())
      for (const name of others) rmSync(join(far, name))
      writeFileSync(target, text)
    }
  })

  it('lässt dort die Hilfsdatei eines anderen Ordners stehen, wenn dessen Akten geändert werden', () => {
    const name = `.akte-01234567-${randomUUID()}.log`
    writeFileSync(join(far, name), 'fremd')
    withRecordLock(far, () => undefined)
    expect(readdirSync(far).sort()).toEqual([name, 'ziel.md'])
  })
})

it.skipIf(process.platform === 'win32' || process.getuid?.() === 0)(
  'in einem nur lesbaren Ordner liest das Skript noch, schreibt aber nichts',
  async () => {
    const project = join(folder, 'projekt')
    const text = '---\nschema_version: 3\nid: a\ntitle: T\nbranch: a\n---\nText\n'
    const records = recordFolder(project, { 'a.md': text })
    const run = (...args: string[]) => start(RECORD_SCRIPT, [...args, '--dir', project]).ran
    chmodSync(records, 0o555)
    try {
      expect(await run('--migrate')).toMatchObject({ status: 0, stderr: '' })
      expect((await run('--set', '--id', 'a', '--stage', 'design')).stderr).toContain('Nicht geschrieben (EACCES)')
      expect(contents(records)).toEqual({ 'a.md': text })
    } finally {
      chmodSync(records, 0o755)
    }
  }
)
