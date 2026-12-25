/** Was mit der Datei einer Akte geschieht, wenn `scripts/lib/record-file.mjs` sie ersetzt: auf dem echten System. */
import { execFileSync, spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { chmodSync, lstatSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs'
import { symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { processAlive } from '../../../scripts/lib/file-lock.mjs'
import { withRecordLock } from '../../../scripts/lib/record-file.mjs'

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
