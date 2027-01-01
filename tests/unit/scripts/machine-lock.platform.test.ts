// Die Sperre „eine große Prüfung zur Zeit“ (infrastructure/46), mit echten Prozessen und einer eigenen Sperrdatei. Sie gilt
// nur unter Linux auf einem kleinen Rechner; anderswo ist zu sehen, dass sie niemanden aufhält.
import { spawn, spawnSync, type ChildProcess } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { lockFile, lockOwners, takeLock } from '@scripts/lib/machine-lock.mjs'
import { NEEDS } from '@scripts/lib/machine-queue.mjs'
import manifest from '../../../package.json' with { type: 'json' }

const linux = process.platform === 'linux'
const module = pathToFileURL(join(process.cwd(), 'scripts/lib/machine-queue.mjs')).href
const script = (then: string) =>
  `const { takeTurn } = await import(${JSON.stringify(module)})
   const release = await takeTurn('probe', { need: { gb: 0, cpu: 0 }, pollMs: 50 }); console.log('los'); ${then}`
const forever = 'setInterval(() => {}, 1000)'

describe('lockOwners', () => {
  it('nennt den Inhaber der Datei, keine Wartenden und keine anderen Sperren', () => {
    const text = [
      '1: POSIX  ADVISORY  WRITE 10 08:12:77 0 EOF',
      '2: FLOCK  ADVISORY  WRITE 11 08:12:77 0 EOF',
      '2: -> FLOCK  ADVISORY  WRITE 12 08:12:77 0 EOF',
      '3: FLOCK  ADVISORY  WRITE 13 08:12:777 0 EOF'
    ].join('\n')
    expect(lockOwners(text, 77)).toEqual([11])
    expect(lockOwners('pos:\t0\nlock:\t1: FLOCK  ADVISORY  WRITE 14 103:02:77 0 EOF\n', 77)).toEqual([14])
  })
})

it('ist dieselbe Datei, die Sessions von Hand sperren', () => {
  expect(lockFile({}).replaceAll('\\', '/')).toMatch(/\/\.cache\/minimap-schwerer-lauf\.lock$/)
})

it('stellt Typprüfung, oxlint und ESLint über schwer.mjs an, jede mit einem Bedarf', () => {
  const scripts: Record<string, string> = manifest.scripts
  for (const name of ['typecheck', 'lint', 'lint:eslint']) {
    expect(scripts[name]).toMatch(new RegExp(`^node scripts/quality/schwer\\.mjs ${name} `))
    expect(NEEDS).toHaveProperty([name])
  }
})

describe('eine große Prüfung zur Zeit', { timeout: 30_000 }, () => {
  let dir = ''
  let children: ChildProcess[] = []
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'minimap-sperre-'))
  })
  afterEach(() => {
    for (const child of children) child.kill('SIGKILL')
    children = []
    rmSync(dir, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 })
  })

  const file = () => join(dir, 'schwerer-lauf.lock')
  function environment(extra: NodeJS.ProcessEnv = {}): NodeJS.ProcessEnv {
    const env = { ...process.env, MINIMAP_WARTESCHLANGE_ORDNER: dir, MINIMAP_KLEINER_RECHNER: '1' }
    for (const key of ['CI', 'MINIMAP_WARTESCHLANGE', 'MINIMAP_WARTESCHLANGE_ANTEIL'])
      delete env[key as keyof typeof env]
    return { ...env, ...extra }
  }
  function start(command: string, args: string[], extra?: NodeJS.ProcessEnv) {
    const child = spawn(command, args, { env: environment(extra) })
    children.push(child)
    const output = { out: '', err: '' }
    child.stdout.on('data', (data) => (output.out += String(data)))
    child.stderr.on('data', (data) => (output.err += String(data)))
    return { child, output }
  }
  const node = (then: string, extra?: NodeJS.ProcessEnv) =>
    start(process.execPath, ['--input-type=module', '-e', script(then)], extra)
  const until = (check: () => void) => vi.waitFor(check, { timeout: 15_000, interval: 50 })
  const isFree = () => spawnSync('flock', ['-n', file(), 'true']).status === 0

  it.runIf(linux)(
    'wartet auch neben einem Befehl ohne Bedarf, nennt den Inhaber und startet nach seinem Abbruch',
    async () => {
      const first = node(forever)
      await until(() => expect(first.output.out).toContain('los'))
      const second = node('')
      const owner = `probe in ${process.cwd()} (Prozess ${first.child.pid})`
      await until(() => expect(second.output.err).toContain(`probe wartet auf: ${owner}`))
      expect(second.output.out).toBe('')
      first.child.kill('SIGKILL')
      await until(() => expect(second.output.out).toContain('los'))
      await until(() => expect(isFree()).toBe(true))
    }
  )

  it.runIf(linux)('lässt keine Sperre zurück, wenn ein Wartender abgebrochen wird', async () => {
    const first = node(`process.stdin.once('data', () => release()); ${forever}`)
    await until(() => expect(first.output.out).toContain('los'))
    const waiting = node(forever)
    await until(() => expect(waiting.output.err).toContain('wartet auf'))
    waiting.child.kill('SIGKILL')
    first.child.stdin.write('frei\n')
    await until(() => expect(isFree()).toBe(true))
  })

  it.runIf(linux)('wartet auf ein `flock` von Hand und nennt dessen Befehl', async () => {
    const byHand = start('flock', [file(), 'sh', '-c', 'echo da; exec sleep 60'])
    await until(() => expect(byHand.output.out).toContain('da'))
    const second = node('')
    await until(() => expect(second.output.err).toMatch(/probe wartet auf: flock .*sleep 60/))
    expect(second.output.out).toBe('')
  })

  it.runIf(linux)('wartet unter `flock` von Hand nicht auf sich selbst, auch wenn `flock` schon fort ist', async () => {
    const inner = ['--input-type=module', '-e', script('')]
    const direct = start('flock', [file(), process.execPath, ...inner])
    await until(() => expect(direct.output.out).toContain('los'))
    // Die Shell sperrt ihre eigene Datei: Der Prozess, der im Kernel als Inhaber steht, ist beendet.
    const shell = start('sh', ['-c', `exec 9>"$1"; flock 9; shift; "$@"`, 'sh', file(), process.execPath, ...inner])
    await until(() => expect(shell.output.out).toContain('los'))
    expect(direct.output.err + shell.output.err).toBe('')
  })

  it.runIf(linux)('nimmt sie nach dem Vorgänger, meldet ihn genau einmal und gibt sie auf Aufruf frei', async () => {
    // Die Shell sperrt ihre eigene Datei: `flock` selbst ist fort, bevor sie sich meldet.
    const before = start('sh', ['-c', 'exec 9>"$1"; flock 9; echo da; exec cat', 'sh', file()])
    await until(() => expect(before.output.out).toContain('da'))
    const tell = vi.fn()
    const taking = takeLock(file(), 'dieser Test', tell, 20)
    await until(() => expect(tell).toHaveBeenCalled())
    before.child.stdin.end()
    const release = await taking
    expect(tell.mock.calls).toEqual([[expect.stringMatching(/^ein Kind des beendeten Prozesses \d+$/)]])
    const next = vi.fn()
    const waiting = takeLock(file(), 'der Nächste', next, 20)
    await until(() => expect(next).toHaveBeenCalledWith('dieser Test'))
    release()
    const releaseNext = await waiting
    releaseNext()
    await until(() => expect(isFree()).toBe(true))
  })

  it.runIf(linux)('nennt nicht sich selbst, wenn die Meldung des eigenen Helfers auf sich warten lässt', async () => {
    writeFileSync(join(dir, 'sh'), '#!/bin/sh\nsleep 0.5\nexec /bin/sh "$@"\n', { mode: 0o755 })
    vi.stubEnv('PATH', `${dir}:${process.env['PATH']}`)
    const tell = vi.fn()
    const release = await takeLock(file(), 'dieser Test', tell, 20)
    vi.unstubAllEnvs()
    release()
    expect(tell).not.toHaveBeenCalled()
  })

  it('hält ohne Schreibrecht an der Datei niemanden auf', async () => {
    writeFileSync(join(dir, 'datei'), '')
    const tell = vi.fn()
    const release = await takeLock(join(dir, 'datei', 'sperre'), 'dieser Test', tell)
    release()
    expect(tell).not.toHaveBeenCalled()
  })

  it('läuft ohne Warteschlange, wenn ihr Ordner nicht anzulegen ist, und sagt es', async () => {
    writeFileSync(join(dir, 'datei'), '')
    const { output } = node('', { MINIMAP_WARTESCHLANGE_ORDNER: join(dir, 'datei', 'ordner') })
    await until(() => expect(output.out).toContain('los'))
    expect(output.err).toContain('probe läuft ohne Warteschlange')
  })

  it('hält in der CI, abgeschaltet und auf einem großen Rechner niemanden auf', async () => {
    const all = [{ CI: '1' }, { MINIMAP_WARTESCHLANGE: 'aus' }, { MINIMAP_KLEINER_RECHNER: '0' }].map((extra) =>
      node(forever, extra)
    )
    await until(() => expect(all.map(({ output }) => output.out.trim())).toEqual(['los', 'los', 'los']))
    expect(existsSync(file())).toBe(false)
  })
})
