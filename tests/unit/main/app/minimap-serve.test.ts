/**
 * `minimap serve` in der CLI (agenten-zugriff/32) mit einem Kern aus dem Test: Wort und Exitcode je Ausgang, Strg+C als
 * Zeile, und kein Start, wenn schon ein Kern läuft oder ein anderer Befehl kommt.
 */
import { EventEmitter } from 'node:events'
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest'
import { runMinimapCli } from '@src/main/app/minimap-cli'
import { linuxRoot, systemService } from '@src/main/app/minimap-serve-host'
import type { ServeParts } from '@src/main/app/minimap-serve'
import type { AgentDoorClient } from '@src/main/ports/agent-api-door'
import type { CoreEnd, CoreLauncher } from '@src/main/ports/core-launcher'
import { coreEventLine } from '@src/shared/agent-api/core-events'
import { AGENT_API_VERSION } from '@src/shared/agent-api/define-operation'
import { EXAMPLE_OPERATIONS } from '@tests/support/agent-api-example'
import { deferred } from '@tests/support/deferred'

const closed: AgentDoorClient = { ask: async () => ({ reason: 'app-not-running' }) }

function setup(over: Partial<ServeParts> = {}) {
  const said: string[] = []
  const sent: string[] = []
  const signals = new EventEmitter()
  const end = deferred<CoreEnd>()
  const kill = vi.fn(() => end.resolve({ code: null, errors: '' }))
  let line: (text: string) => void = () => {}
  const launch = vi.fn<CoreLauncher['launch']>(async (onLine) => {
    line = onLine
    return { send: (text) => void sent.push(text), kill, ended: end.promise }
  })
  const serve: ServeParts = {
    linuxRoot: false,
    launcher: { launch },
    door: closed,
    signals,
    say: { out: (text) => void said.push(`out ${text}`), error: (text) => void said.push(`err ${text}`) },
    ...over
  }
  const run = (argv: string[] = ['serve'], language = 'de') =>
    runMinimapCli({
      argv,
      env: { MINIMAP_LANGUAGE: language },
      cwd: '/',
      locale: 'de-DE',
      door: closed,
      operations: EXAMPLE_OPERATIONS,
      serve
    })
  const launched = () => vi.waitFor(() => expect(signals.listenerCount('SIGINT')).toBe(1))
  return { said, sent, signals, kill, launch, run, launched, ended: end.resolve, line: (text: string) => line(text) }
}

const ready = coreEventLine({ event: 'ready', server: 'on' })
const nothing = { stdout: '', stderr: '', exitCode: 0 }

afterEach(() => vi.useRealTimers())

describe('minimap serve', () => {
  it('nur der direkte Start durch systemd zählt, die Kennung eines Terminals genügt nicht', () => {
    const env = { SYSTEMD_EXEC_PID: '32', INVOCATION_ID: 'abc' }
    expect(systemService('linux', 32, env)).toBe(true)
    expect(systemService('linux', 33, env)).toBe(false)
    expect(systemService('linux', 32, { INVOCATION_ID: 'abc' })).toBe(false)
    expect(systemService('darwin', 32, env)).toBe(false)
    expect(systemService('win32', 32, env)).toBe(false)
  })
  it('im Dienst setzt nur SIGTERM das Ende durch und nennt die Arbeit einmal', async () => {
    const { run, launched, launch, line, sent, said, signals, ended } = setup({ service: true })
    const done = run()
    await launched()
    expect(launch).toHaveBeenCalledWith(expect.any(Function), ['--systemd-service'])
    line(ready)
    signals.emit('SIGINT')
    signals.emit('SIGTERM')
    expect(sent).toEqual(['stop', 'service-stop'])
    line(coreEventLine({ event: 'service-ending', reason: 'session-running' }))
    ended({ code: 0, errors: '' })
    expect(await done).toEqual(nothing)
    expect(said).toEqual(['out Kern bereit\n', 'err Dienst wird beendet (eine Session läuft)\n'])
  })

  it.each([
    ['linux', 0, true],
    ['linux', 1000, false],
    ['darwin', 0, false],
    ['win32', undefined, false]
  ] as const)('System %s und effektive Kennung %s', (system, uid, refused) => {
    expect(linuxRoot(system, uid)).toBe(refused)
  })
  it.each([
    ['de', 'gewöhnlicher Nutzer'],
    ['en', 'regular user']
  ])('weist root vor jedem Zugriff ab (%s)', async (language, text) => {
    const ask = vi.fn(closed.ask)
    const { run, launch } = setup({ linuxRoot: linuxRoot('linux', 0), door: { ask } })
    vi.stubEnv('ELECTRON_DISABLE_SANDBOX', '1')
    try {
      expect(await run(['serve'], language)).toMatchObject({ exitCode: 1, stderr: expect.stringContaining(text) })
      expect(launch).not.toHaveBeenCalled()
      expect(ask).not.toHaveBeenCalled()
    } finally {
      vi.unstubAllEnvs()
    }
  })

  it.each([
    ['de', 'vertraue ihnen im Fenster'],
    ['en', 'trust them in the window']
  ])('nennt wartende Erweiterungen einmal (%s)', async (language, text) => {
    const input = { discard: vi.fn(), lines: vi.fn() }
    const { run, launched, line, said, sent, ended } = setup({ input })
    const done = run(['serve'], language)
    await launched()
    line(coreEventLine({ event: 'ready', server: 'on', waiting: true }))
    ended({ code: 0, errors: '' })
    expect(await done).toEqual(nothing)
    expect(said).toEqual([expect.stringMatching(/^out /), expect.stringContaining(text)])
    expect(sent).toEqual([])
    expect(input.lines).not.toHaveBeenCalled()
    expect(input.discard).not.toHaveBeenCalled()
  })
  it('meldet „bereit“ sofort, bittet den Kern bei Strg+C um sein Ende und endet mit ihm', async () => {
    const { run, launched, line, said, sent, signals, ended } = setup()
    const done = run()
    await launched()
    line('')
    line(ready)
    expect(said).toEqual(['out Kern bereit\n'])
    expect(sent).toEqual([])
    signals.emit('SIGINT')
    expect(sent).toEqual(['stop'])
    ended({ code: 0, errors: 'Rauschen' })
    expect(await done).toEqual(nothing)
    expect(signals.listenerCount('SIGINT') + signals.listenerCount('SIGTERM')).toBe(0)
  })

  it('sagt, wenn noch etwas läuft, und bleibt mit dem Kern im Vordergrund', async () => {
    const { run, launched, line, said, sent, signals, ended } = setup()
    const done = run()
    await launched()
    line(ready)
    signals.emit('SIGINT')
    line(coreEventLine({ event: 'busy', reason: 'session-running' }))
    expect(said.at(-1)).toBe('err Kern läuft weiter: eine Session läuft. Noch einmal Strg+C beendet ihn trotzdem\n')
    signals.emit('SIGTERM')
    expect(sent).toEqual(['stop', 'stop'])
    ended({ code: 0, errors: '' })
    expect(await done).toEqual(nothing)
  })

  it('nennt den ausgeschalteten Server neben „bereit“', async () => {
    const { run, launched, line, said, ended } = setup()
    const done = run()
    await launched()
    line(coreEventLine({ event: 'ready', server: 'off' }))
    expect(said).toEqual(['out Kern bereit\n', 'err Server minimap aus\n'])
    ended({ code: 0, errors: '' })
    await done
  })

  it.each(['reply', 'no-answer'])('startet nichts, wenn schon ein Kern läuft (%s)', async (kind) => {
    const door: AgentDoorClient = {
      ask: async () => (kind === 'reply' ? { reply: { ok: false } } : { reason: 'no-answer' })
    }
    const { run, launch } = setup({ door })
    expect(await run()).toEqual({ stdout: 'Kern läuft schon\n', stderr: '', exitCode: 0 })
    expect(launch).not.toHaveBeenCalled()
  })

  it('war ein anderer Start schneller, läuft der Kern schon', async () => {
    const ask = vi.fn<AgentDoorClient['ask']>(async () => ({ reply: {} }))
    ask.mockResolvedValueOnce({ reason: 'app-not-running' })
    const { run, launched, ended } = setup({ door: { ask } })
    const done = run()
    await launched()
    ended({ code: 0, errors: '' })
    expect(await done).toMatchObject({ stdout: 'Kern läuft schon\n', exitCode: 0 })
  })

  it('startet der andere Kern noch, wartet der Befehl auf dessen Tür, statt zu scheitern (SERVE-3)', async () => {
    let asked = 0
    const door: AgentDoorClient = { ask: async () => (++asked < 5 ? { reason: 'app-not-running' } : { reply: {} }) }
    const { run, launch, launched, ended } = setup({ door })
    const done = run()
    await launched()
    ended({ code: 0, errors: '' })
    expect(await done).toEqual({ stdout: 'Kern läuft schon\n', stderr: '', exitCode: 0 })
    expect(launch).toHaveBeenCalledOnce()
  })

  it('endet der andere Kern gerade, startet der Befehl danach selbst', async () => {
    vi.useFakeTimers()
    const { run, launch, said } = setup()
    const core = (code: number) => ({ send: () => {}, kill: () => {}, ended: Promise.resolve({ code, errors: '' }) })
    launch.mockResolvedValueOnce(core(0)).mockImplementationOnce(async (onLine) => {
      onLine(ready)
      return core(0)
    })
    const done = run()
    await vi.advanceTimersByTimeAsync(5_000)
    expect(await done).toEqual(nothing)
    expect(said).toEqual(['out Kern bereit\n'])
    expect(launch).toHaveBeenCalledTimes(2)
  })

  it('hält jemand die Instanz und öffnet nie eine Tür, gibt der Befehl auf', async () => {
    vi.useFakeTimers()
    const { run, launch } = setup()
    launch.mockImplementation(async () => ({
      send: () => {},
      kill: () => {},
      ended: Promise.resolve({ code: 0, errors: '' })
    }))
    const done = run()
    await vi.advanceTimersByTimeAsync(40_000)
    expect(await done).toMatchObject({ stderr: 'Kern nicht gestartet (start-failed)\n', exitCode: 1 })
  })

  it('ohne Programm der App ein Grund und Exitcode 4', async () => {
    const { run } = setup({ launcher: { launch: async () => ({ reason: 'app-not-found' }) } })
    expect(await run()).toEqual({
      stdout: '',
      stderr: 'Programm der App nicht gefunden (app-not-found)\n',
      exitCode: 4
    })
  })

  it('endet der Kern ohne „bereit“, steht dabei, was das Programm sagte', async () => {
    const { run, launched, ended } = setup()
    const done = run(['serve'], 'en')
    await launched()
    ended({ code: 1, errors: 'Missing X server\n' })
    expect(await done).toEqual({
      stdout: '',
      stderr: 'core not started (start-failed)\nMissing X server\n',
      exitCode: 1
    })
  })

  it('bleibt die Tür zu, nennt der Befehl ihren Grund, auch wenn der Kern geordnet endet', async () => {
    const { run, launched, line, ended } = setup()
    const done = run()
    await launched()
    line(coreEventLine({ event: 'closed', reason: 'listen-failed' }))
    ended({ code: 0, errors: '' })
    expect(await done).toMatchObject({ stderr: 'lokale Tür nicht geöffnet (listen-failed)\n', exitCode: 1 })
  })

  it('stürzt der bereite Kern ab, ist das kein Erfolg', async () => {
    const { run, launched, line, ended } = setup()
    const done = run()
    await launched()
    line(ready)
    ended({ code: null, errors: '' })
    expect(await done).toMatchObject({ stderr: 'Kern unerwartet beendet (core-ended)\n', exitCode: 1 })
  })

  it('wird der Kern nicht rechtzeitig bereit, bittet der Befehl ihn um sein Ende und setzt es dann durch', async () => {
    const { run, sent, kill } = setup({ readyWithinMs: 5, endWithinMs: 5 })
    expect(await run()).toMatchObject({ stderr: 'Kern nicht rechtzeitig bereit (start-timeout)\n', exitCode: 1 })
    expect(sent).toEqual(['stop'])
    expect(kill).toHaveBeenCalledOnce()
  })

  it('nimmt außer --folder keine Angaben an, und --help startet nichts', async () => {
    const { run, launch } = setup()
    expect((await run(['serve', '--json'])).exitCode).toBe(2)
    expect((await run(['serve', 'x'])).exitCode).toBe(2)
    expect((await run(['serve', '--folder'])).exitCode).toBe(2)
    expect((await run(['serve', '--folder', '--json'])).exitCode).toBe(2)
    expect((await run(['stop', '--folder', '/'])).exitCode).toBe(2)
    expect(await run(['serve', '--help'])).toMatchObject({
      stdout:
        'Aufruf: minimap serve [--folder <path>]… [--remote [--pair]]\n\nMinimap ohne Fenster starten, Ende mit Strg+C\n\n' +
        'Optionen:\n  --folder <path>  Umgebung in diesem Ordner öffnen, mehrfach möglich\n' +
        '  --remote         Remote Control einschalten, solange dieses Terminal offen ist; ohne „--folder“ mit den zuletzt offenen Projekten\n' +
        '  --pair           Mit „--remote“: gleich einen Code zum Koppeln zeigen\n',
      exitCode: 0
    })
    expect(launch).not.toHaveBeenCalled()
  })
})

describe('minimap serve --folder (agenten-zugriff/47)', () => {
  const folder = realpathSync.native(mkdtempSync(join(tmpdir(), 'minimap-serve-ordner-')))
  afterAll(() => rmSync(folder, { recursive: true, force: true }))
  const [first, second] = [join(folder, 'eins'), join(folder, 'zwei')]
  for (const path of [first, second]) mkdirSync(path)
  symlinkSync(first, join(folder, 'verweis'), 'junction')
  writeFileSync(join(folder, 'datei'), '')

  it('gibt dem Kern jeden Ordner einmal, unter seinem echten Pfad', async () => {
    const { run, launch, launched, line, ended } = setup()
    const done = run(['serve', '--folder', join(folder, 'verweis'), `--folder=${second}`, '--folder', first])
    await launched()
    line(ready)
    expect(launch.mock.lastCall?.[1]).toEqual([`--folder=${first}`, `--folder=${second}`])
    ended({ code: 0, errors: '' })
    expect(await done).toEqual(nothing)
  })

  it.each([
    ['de', 'Ordner nicht gefunden'],
    ['en', 'folder not found']
  ])(
    'lässt sich einer nicht öffnen, startet nichts, und jeder steht mit seinem Pfad da (%s)',
    async (language, word) => {
      const { run, launch } = setup()
      const [missing, file] = [join(folder, 'fehlt'), join(folder, 'datei')]
      expect(await run(['serve', '--folder', missing, '--folder', first, '--folder', file], language)).toEqual({
        stdout: '',
        stderr: `${word}: ${missing} (folder-not-found)\n${word}: ${file} (folder-not-found)\n`,
        exitCode: 4
      })
      expect(launch).not.toHaveBeenCalled()
    }
  )

  it('Steuerzeichen im Namen eines Ordners erreichen das Terminal nicht', async () => {
    expect((await setup().run(['serve', '--folder', join(folder, 'a\u001Bb')])).stderr).toContain('a\uFFFDb')
  })

  /** Ein Kern, der schon läuft und auf die Frage nach Ordnern `open` nennt. */
  const running = (open?: readonly string[]) => {
    const ask = vi.fn<AgentDoorClient['ask']>(async () => ({
      reply: { apiVersion: AGENT_API_VERSION, ok: true, result: { operations: [], ...(open && { open }) } }
    }))
    return { ...setup({ door: { ask } }), ask }
  }

  it.each([
    ['de', 'Kern läuft schon', 'Ordner schon offen', 'Ordner nicht geöffnet, „--folder“ gilt nur beim Start des Kerns'],
    [
      'en',
      'Core already running',
      'Folder already open',
      'Folder not opened, "--folder" only applies when the core starts'
    ]
  ])('läuft der Kern schon, sagt stderr je Ordner, ob er offen ist (%s)', async (language, already, open, closed) => {
    const { run, launch, ask } = running([first])
    expect(await run(['serve', '--folder', join(folder, 'verweis'), '--folder', second], language)).toEqual({
      stdout: `${already}\n`,
      stderr: `${open}: ${first}\n${closed}: ${second}\n`,
      exitCode: 0
    })
    expect(ask).toHaveBeenLastCalledWith(
      expect.objectContaining({ list: { folders: [first, second] } }),
      expect.anything()
    )
    expect(launch).not.toHaveBeenCalled()
  })

  it('nennt ein älterer Kern keine Ordner oder antwortet keiner, gilt keiner als offen', async () => {
    const stderr = `Ordner nicht geöffnet, „--folder“ gilt nur beim Start des Kerns: ${first}\n`
    expect(await running().run(['serve', '--folder', first])).toMatchObject({ stderr, exitCode: 0 })
    const silent = setup({ door: { ask: async () => ({ reason: 'no-answer' }) } })
    expect(await silent.run(['serve', '--folder', first])).toMatchObject({ stderr, exitCode: 0 })
  })
})

describe('die übrigen Befehle ohne laufenden Kern', () => {
  it.each([
    ['de', 'Minimap läuft nicht, Start mit „minimap serve“ (app-not-running)\n'],
    ['en', 'Minimap is not running, start it with "minimap serve" (app-not-running)\n']
  ])('nennen minimap serve (%s) und starten nichts', async (language, stderr) => {
    const { run, launch } = setup()
    expect(await run(['demo', 'peek'], language)).toEqual({ stdout: '', stderr, exitCode: 5 })
    expect(launch).not.toHaveBeenCalled()
  })

  it('die Hilfe nennt serve', async () => {
    const { run } = setup()
    expect((await run(['--help'])).stdout).toContain('\n  serve      Minimap ohne Fenster starten')
  })
})
