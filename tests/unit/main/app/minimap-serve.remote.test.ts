/**
 * `minimap serve --remote` in der CLI (remote-control/85): nur am Terminal, und nie an einen Kern, der schon
 * läuft.
 */
import { EventEmitter } from 'node:events'
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it, vi } from 'vitest'
import { runMinimapCli } from '@src/main/app/minimap-cli'
import { remoteFrom } from '@src/main/app/serve-folders'
import type { AgentDoorClient } from '@src/main/ports/agent-api-door'
import type { CoreEnd, CoreLauncher } from '@src/main/ports/core-launcher'
import { coreEventLine } from '@src/shared/agent-api/core-events'
import { deferred } from '@tests/support/deferred'

const base = realpathSync(mkdtempSync(join(tmpdir(), 'minimap-serve-remote-')))
const [first, second] = [join(base, 'eins'), join(base, 'zwei')]
mkdirSync(first)
mkdirSync(second)
symlinkSync(first, join(base, 'verweis'), 'dir')
afterAll(() => rmSync(base, { recursive: true, force: true }))

const closed: AgentDoorClient = { ask: async () => ({ reason: 'app-not-running' }) }

function setup({ door = closed, interactive = true, output = true, env = {} as Record<string, string> } = {}) {
  const end = deferred<CoreEnd>()
  const said: string[] = []
  let line: (text: string) => void = () => {}
  const launch = vi.fn<CoreLauncher['launch']>(async (onLine) => {
    line = onLine
    return { send: () => {}, kill: () => {}, ended: end.promise }
  })
  const input = { discard: vi.fn(), lines: vi.fn() }
  const run = (argv: string[], language = 'de') =>
    runMinimapCli({
      argv: ['serve', ...argv],
      env: { MINIMAP_LANGUAGE: language, ...env },
      cwd: base,
      locale: 'de-DE',
      door: closed,
      interactive,
      serve: {
        linuxRoot: false,
        launcher: { launch },
        door,
        signals: new EventEmitter(),
        say: { out: (text) => void said.push(text), error: (text) => void said.push(text) },
        ...(output && { input })
      }
    })
  return { run, launch, said, ended: end.resolve, line: (text: string) => line(text) }
}

describe('minimap serve --remote (remote-control/85)', () => {
  it('gibt dem Kern jeden Ordner einmal und kanonisch, dazu die Freigabe', async () => {
    const { run, launch, line, said, ended } = setup()
    const done = run(['--remote', '--folder', 'verweis', '--pair', `--folder=${second}`, '--folder', first])
    await vi.waitFor(() => expect(launch).toHaveBeenCalled())
    const args = launch.mock.lastCall?.[1] ?? []
    expect(args).toEqual([`--folder=${first}`, `--folder=${second}`, '--serve-remote', '--serve-pair'])
    expect(remoteFrom(args)).toEqual({ pair: true })
    line(coreEventLine({ event: 'ready', server: 'on' }))
    ended({ code: 0, errors: '' })
    expect(await done).toMatchObject({ exitCode: 0 })
    expect(said).toEqual(['Kern bereit\n'])
  })

  it('ohne Ordner startet der Kern mit den zuletzt offenen Projekten', async () => {
    const { run, launch, line, ended } = setup()
    const done = run(['--remote'])
    await vi.waitFor(() => expect(launch).toHaveBeenCalled())
    expect(launch.mock.lastCall?.[1]).toEqual(['--serve-remote'])
    line(coreEventLine({ event: 'ready', server: 'on' }))
    ended({ code: 0, errors: '' })
    await done
  })

  it.each([
    ['de', 'Remote Control ist an: In der App ist „Beim Start von Minimap aktivieren“ gewählt. '],
    ['en', 'Remote Control is on: "Enable when Minimap starts" is selected in the app. ']
  ])(
    'ein gewöhnliches serve sagt, wenn die App Remote Control mit dem Start einschaltet (%s)',
    async (language, words) => {
      const { run, launch, line, said, ended } = setup()
      const done = run(['--folder', first], language)
      await vi.waitFor(() => expect(launch).toHaveBeenCalled())
      line(coreEventLine({ event: 'ready', server: 'on', shares: 'app' }))
      ended({ code: 0, errors: '' })
      await done
      expect(said.join('')).toContain(words)
    }
  )

  it.each([
    ['--pair ohne --remote', ['--pair', '--folder', first]],
    ['--folder ohne Wert', ['--folder', '--remote']],
    ['mit einem Wert', ['--remote=ja', '--folder', first]]
  ])('%s: Eingabe ungültig, nichts startet', async (_name, argv) => {
    const { run, launch } = setup()
    expect((await run(argv)).exitCode).toBe(2)
    expect(launch).not.toHaveBeenCalled()
  })

  it.each([
    ['umgeleitete Eingabe', { interactive: false }, 'no-terminal'],
    ['umgeleitete Ausgabe', { output: false }, 'no-terminal'],
    ['Session von Minimap', { env: { MINIMAP_AGENT_TOKEN: `mma_${'x'.repeat(43)}` } }, 'session-token']
  ])('%s: kein Start, ein gewöhnliches serve geht weiter', async (_name, over, reason) => {
    const { run, launch, ended } = setup(over)
    const refused = await run(['--remote', '--folder', first])
    expect(refused).toMatchObject({ stdout: '', stderr: expect.stringContaining(`(${reason})`) })
    expect(refused.exitCode).not.toBe(0)
    expect(launch).not.toHaveBeenCalled()
    const ordinary = run(['--folder', first])
    await vi.waitFor(() => expect(launch).toHaveBeenCalled())
    expect(launch.mock.lastCall?.[1]).toEqual([`--folder=${first}`])
    ended({ code: 1, errors: '' })
    await ordinary
  })

  it('ein fehlender Ordner unter mehreren: nichts startet, und nur er ist genannt', async () => {
    const { run, launch } = setup()
    const missing = join(base, 'fehlt')
    const { stderr, exitCode } = await run(['--remote', '--folder', first, '--folder', missing])
    expect(stderr).toBe(`Ordner nicht gefunden: ${missing} (folder-not-found)\n`)
    expect(exitCode).toBe(4)
    expect(launch).not.toHaveBeenCalled()
  })

  it.each([
    ['de', 'Kern läuft schon, „--remote“ gilt nur beim Start: Remote Control in Minimap einschalten (core-running)\n'],
    [
      'en',
      'core already running, "--remote" only applies when it starts: turn on Remote Control in Minimap (core-running)\n'
    ]
  ])('läuft schon ein Kern, bekommt er keine Auswahl (%s)', async (language, stderr) => {
    const ask = vi.fn<AgentDoorClient['ask']>(async () => ({ reply: {} }))
    const { run, launch } = setup({ door: { ask } })
    expect(await run(['--remote', '--folder', first], language)).toEqual({ stdout: '', stderr, exitCode: 1 })
    expect(launch).not.toHaveBeenCalled()
    expect(JSON.stringify(ask.mock.calls)).not.toContain(first)
  })

  it.each([
    ['folder-not-found', 4],
    ['remote-unavailable', 1],
    ['remote-failed', 1]
  ] as const)('nennt den Grund des Kerns: %s', async (reason, exitCode) => {
    const { run, launch, line, said, ended } = setup()
    const done = run(['--remote', '--folder', first])
    await vi.waitFor(() => expect(launch).toHaveBeenCalled())
    line(coreEventLine({ event: 'remote-closed', reason }))
    ended({ code: 0, errors: '' })
    expect(await done).toMatchObject({ exitCode, stderr: expect.stringContaining(`(${reason})`) })
    expect(said).toEqual([])
  })
})
