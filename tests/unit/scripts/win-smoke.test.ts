import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

// Job-Objekt und process.exit gehören nur in den Kindprozess des Tests.
function run(script: string) {
  return spawnSync(process.execPath, ['--input-type=module', '-e', script], {
    cwd: join(import.meta.dirname, '../../..'),
    encoding: 'utf8',
    timeout: 10_000
  })
}

describe('Starttest des Windows-Pakets (technik/198)', () => {
  it('fragt nur den gemeldeten Port ab und verwirft Fenster nach einem Wechsel der Instanz', () => {
    const result = run(`
      import { PassThrough } from 'node:stream'
      import { devtools } from './scripts/lib/devtools.mjs'
      const stderr = new PassThrough()
      const { targets } = devtools({ stderr, exitCode: null, signalCode: null })
      const own = 'ws://127.0.0.1:51312/devtools/browser/eigene'
      let endpoint = own
      globalThis.fetch = async url => {
        console.log(url)
        const data = url.endsWith('/list') ? [{ type: 'page' }] : { webSocketDebuggerUrl: endpoint }
        return Response.json(data)
      }
      stderr.write('DevTools listening on ' + own + '\\r\\n')
      console.log((await targets()).length)
      endpoint = 'ws://127.0.0.1:51312/devtools/browser/fremde'
      await targets()
    `)
    expect(result.stdout).toContain('http://127.0.0.1:51312/json/list')
    expect(result.stdout.split(/\r?\n/)).toContain('1')
    expect(result.status).toBe(1)
    expect(result.stderr).toContain('DevTools-Port gehört nicht mehr zur gestarteten App')
  })

  it('erfasst nur die eigene von zwei Instanzen derselben ausführbaren Datei', ({ skip }) => {
    if (process.platform !== 'win32') return skip('Das Job-Objekt gibt es unter Windows.')
    // Auch der Testläufer ist eine Instanz derselben node.exe außerhalb des Jobs.
    const result = run(`
      import { spawn } from 'node:child_process'
      import { createRequire } from 'node:module'
      import { windowsSmokeJob } from './scripts/lib/win-smoke.mjs'
      const addon = createRequire(import.meta.url)('./native/job-object/prebuilds/win32-x64/job_object.node')
      const leftover = windowsSmokeJob(addon)
      const child = spawn(process.execPath, ['-e', 'setTimeout(() => {}, 10000)'], { stdio: 'ignore' })
      child.unref()
      console.log(JSON.stringify({ child: child.pid, pids: leftover().map(p => p.pid) }))
    `)
    expect(result.status, result.stderr).toBe(0)
    const { child, pids } = JSON.parse(result.stdout)
    expect(pids).toEqual([child])
    expect(pids).not.toContain(process.pid)
  })

  it.for([
    { title: 'meldet nach 15 s die noch laufende App', exitCode: null },
    { title: 'scheitert auch nach regulärem Ende der App am Restprozess', exitCode: 0 }
  ])('$title und lässt eine neu vergebene PID unberührt', ({ exitCode }, { onTestFinished }) => {
    const work = mkdtempSync(join(tmpdir(), 'minimap-smoke-test-'))
    onTestFinished(() => rmSync(work, { recursive: true, force: true }))
    const result = run(`
      import { finish } from './scripts/lib/smoke.mjs'
      let now = 0
      Date.now = () => now += 10_000
      // Nur das Handle der eigenen App bleibt gültig. PID 42 ist inzwischen fremd.
      const app = { pid: 41, exitCode: ${exitCode}, signalCode: null, kill: () => console.log('App') }
      const leftover = () => [{ pid: 42, name: 'Minimap.exe' }]
      process.kill = pid => console.log('PID ' + pid)
      await finish({ app, leftover, work: ${JSON.stringify(work)}, settle: 0 })
    `)
    expect(result.status).toBe(1)
    expect(result.stdout.trim()).toBe(exitCode === null ? 'App' : '')
    expect(result.stderr.includes('App (PID 41) nach 15 s nicht beendet.')).toBe(exitCode === null)
    expect(result.stderr).toContain('Minimap.exe (42)')
  })
})
