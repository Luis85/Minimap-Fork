/** Linux startet den Helfer erst beim Beenden. Nur die PIDs und die Länge der Frist ersetzen wir im Test. */
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, onTestFinished, vi } from 'vitest'
import { alive } from '@tests/e2e/updates/update-process.mjs'
import { scheduleAppImageRestart } from '@src/main/adapters/electron/relaunch'

const { start, quit } = vi.hoisted(() => ({
  start: vi.fn((_shell: string, _args: string[]) => ({ once: vi.fn(), unref: vi.fn() })),
  quit: vi.fn((_event: string, _listener: () => void) => {})
}))
vi.mock('@src/main/adapters/electron/app-shell', () => ({ electronAppShell: { info: () => ({ logs: '/tmp' }) } }))
vi.mock('electron', () => ({ app: { once: quit } }))
vi.mock('node:child_process', async (original) => ({
  ...(await original<typeof import('node:child_process')>()),
  spawn: start
}))

function helper() {
  const folder = mkdtempSync(join(tmpdir(), 'Minimap Test-'))
  onTestFinished(() => rmSync(folder, { recursive: true, force: true }))
  const log = join(folder, 'main.log')
  const literal = 'mit Leerzeichen $HOME $(echo nein)'
  scheduleAppImageRestart('/bin/echo', [literal])
  const callback = quit.mock.lastCall
  if (!callback) throw new Error('Kein Neustart vorgemerkt')
  callback[1]()
  const call = start.mock.lastCall
  if (!call) throw new Error('Kein Helfer gestartet')
  const [shell, args] = call
  function run(pid: number | '', runtime = '', tries = 10) {
    return spawnSync(shell, [...args.slice(0, 4), String(pid), runtime, log, String(tries), ...args.slice(8)], {
      encoding: 'utf8',
      timeout: 3000
    })
  }
  return { log, literal, run, shell, args }
}

describe.runIf(process.platform === 'linux')('AppImage-Helfer mit /usr/bin/env bash', () => {
  it('übergibt weder fd 3 noch einen zweistelligen Deskriptor an das neue AppImage', () => {
    const { shell, args, log } = helper()
    const inherit = 'exec 3</dev/null 23</dev/null; exec "$@"'
    const inspect = ['-c', 'for fd in 3 23; do if [[ -L /proc/$$/fd/$fd ]]; then echo "$fd"; fi; done; echo gestartet']
    const probe = (command: string[]) =>
      spawnSync('/usr/bin/env', ['bash', '-c', inherit, 'bash', ...command, '/usr/bin/env', 'bash', ...inspect], {
        encoding: 'utf8',
        timeout: 3000
      })
    const before = probe([])
    expect(before.status).toBe(0)
    expect(before.stdout).toBe('3\n23\ngestartet\n')
    const after = probe([shell, ...args.slice(0, 4), '', '', log, '1'])
    expect(after.status).toBe(0)
    expect(after.stdout).toBe('gestartet\n')
  })

  it('protokolliert den Fristablauf und startet keine zweite Instanz', () => {
    const { log, run } = helper()
    const result = run(process.pid, '', 1)
    expect(result.status).toBe(1)
    expect(result.stdout).toBe('')
    expect(JSON.parse(readFileSync(log, 'utf8'))).toMatchObject({
      level: 'error',
      operation: 'app.relaunch',
      reason: 'timeout'
    })
  })

  it.each(['App', 'Laufzeit'] as const)(
    'wartet auf die langsame %s und akzeptiert danach auch einen Zombie',
    async (role) => {
      const { run, literal } = helper()
      const { spawn } = await vi.importActual<typeof import('node:child_process')>('node:child_process')
      // spawnSync blockiert die Ereignisschleife: Node kann das beendete Kind bis zum Ende der Probe nicht abholen.
      const child = spawn('/bin/sleep', ['0.3'])
      if (!child.pid) throw new Error('Kein Vorgänger gestartet')
      const result = role === 'App' ? run(child.pid) : run('', String(child.pid))
      expect(readFileSync('/proc/' + child.pid + '/status', 'utf8')).toMatch(/^State:\s+Z/m)
      expect(alive(process.pid)).toBe(true)
      expect(alive(child.pid)).toBe(false)
      expect(result.status).toBe(0)
      expect(result.stdout).toBe(literal + '\n')
    }
  )
})
