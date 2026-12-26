/** `minimap token` in der CLI (agenten-zugriff/35, ADR 0059): Kommandozeile, Verweigerungen vor jeder Frage, Ausgaben. */
import { resolve } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { runMinimapCli, type MinimapCliRun } from '@src/main/app/minimap-cli'
import type { AgentDoorClient } from '@src/main/ports/agent-api-door'
import { AGENT_API_VERSION } from '@src/shared/agent-api/define-operation'
import { refusedReply } from '@src/shared/agent-api/door-frames'
import { messagesFor } from '@src/shared/i18n'

const TOKEN = `mmc_${'a'.repeat(43)}`
const HOME = resolve('/arbeit')
const row = { client: 'c1', name: 'Skript', folder: HOME, hint: 'mmc_aaaa…', level: 'see' }
const other = { ...row, client: '-c2', folder: resolve('/anders'), level: 'off' }

type Asked = Awaited<ReturnType<AgentDoorClient['ask']>>
const done = (result: object): Asked => ({ reply: { apiVersion: AGENT_API_VERSION, ok: true, result } })
const listed = (...tokens: object[]) => done({ tokens, server: 'on' })

/** Die Tür antwortet der Reihe nach; `run` ruft `minimap token …` an einem Terminal. */
function setup(...answers: Asked[]) {
  const ask = vi.fn<AgentDoorClient['ask']>(async () => answers.shift() ?? { reason: 'app-not-running' })
  const elsewhere = vi.fn<AgentDoorClient['ask']>()
  const run = (argv: string[], over: Partial<MinimapCliRun> = {}) =>
    runMinimapCli({
      argv: ['token', ...argv],
      env: { MINIMAP_LANGUAGE: 'de' },
      cwd: HOME,
      locale: 'de-DE',
      interactive: true,
      door: { ask: elsewhere },
      serve: {
        launcher: { launch: vi.fn() },
        door: { ask },
        signals: process,
        say: { out: () => {}, error: () => {} }
      },
      ...over
    })
  /** Was die CLI verlangte, je Frage der Inhalt des Rahmens `token`. */
  const commands = () => ask.mock.calls.map(([frame]) => (frame as { token: unknown }).token)
  return { run, ask, elsewhere, commands }
}

const CREATE = ['create', '--folder', '.', '--name', 'Skript']
const REVOKE = ['revoke', '--name', 'Skript']
const GRANT = ['grant', '--name', 'Skript']

describe('minimap token', () => {
  it('create: das Token allein auf stdout, der Rest auf stderr; gefragt wird die Tür des Profils', async () => {
    const { run, elsewhere, ask } = setup(done({ ...row, server: 'on', token: TOKEN }))
    expect(await run([...CREATE, '--level', 'see'])).toEqual({
      stdout: `${TOKEN}\n`,
      stderr: `Client-Token angelegt: Skript · ${HOME} · Sehen\n`,
      exitCode: 0,
      lost: expect.stringContaining('--client=c1')
    })
    const create = { name: 'Skript', folder: HOME, level: 'see' }
    expect(ask.mock.calls[0]?.[0]).toEqual({ apiVersion: AGENT_API_VERSION, token: { create } })
    expect(elsewhere).not.toHaveBeenCalled()
  })

  it('create --json: die Hülle, das Token nur in result.token', async () => {
    const { run } = setup(done({ ...row, server: 'on', token: TOKEN }))
    const said = await run([...CREATE, '--json'])
    expect(said).toMatchObject({ stderr: '', exitCode: 0 })
    expect(String(said.stdout).split(TOKEN)).toHaveLength(2)
    expect(JSON.parse(String(said.stdout))).toMatchObject({ ok: true, result: { token: TOKEN } })
  })

  it('list: Kennung, Name, Ordner, gekürztes Token und Stufe; Steuerzeichen erreichen das Terminal nicht', async () => {
    const { run } = setup(listed(row, { ...other, name: 'a\u001B[2J\u009B1m\u202Eb' }))
    const lines = String((await run(['list'])).stdout).split('\n')
    expect(lines[0]).toMatch(/^c1 +Skript +\S+ +mmc_aaaa… +Sehen$/)
    expect(lines[1]).toMatch(/^-c2 +a\uFFFD\[2J\uFFFD1m\uFFFDb +\S+ +mmc_aaaa… +Aus$/)
  })

  it.each([
    [['list'], { interactive: false }, 'no-terminal'],
    [CREATE, { interactive: false }, 'no-terminal'],
    [REVOKE, { interactive: false }, 'no-terminal'],
    [GRANT, { interactive: false }, 'no-terminal'],
    [['list'], { env: { MINIMAP_AGENT_TOKEN: 'mma_x' } }, 'session-token'],
    [CREATE, { env: { MINIMAP_AGENT_TOKEN: 'mma_x' } }, 'session-token'],
    [REVOKE, { env: { MINIMAP_AGENT_TOKEN: 'mma_x' } }, 'session-token'],
    [GRANT, { env: { MINIMAP_AGENT_TOKEN: 'mma_x' } }, 'session-token'],
    [[...CREATE, '--level', 'control'], {}, 'level-too-high'],
    [[...GRANT, '--level', 'control'], {}, 'level-too-high']
  ])('%j mit %j: %s, Exitcode 3, ohne den Kern zu fragen', async (argv, over, reason) => {
    const { run, ask, elsewhere } = setup(listed(row))
    expect(await run(argv, over)).toMatchObject({
      stdout: '',
      stderr: expect.stringContaining(`(${reason})`),
      exitCode: 3
    })
    const enveloped = await run([...argv, '--json'], over)
    expect(JSON.parse(String(enveloped.stdout))).toMatchObject({ ok: false, reason })
    expect(enveloped.exitCode).toBe(3)
    expect(ask).not.toHaveBeenCalled()
    expect(elsewhere).not.toHaveBeenCalled()
  })

  it.each([
    [['create', '--name', 'A'], '--folder'],
    [['create', '--folder', '.'], '--name'],
    [['create', '--folder', '.', '--name', ' '], '--name'],
    [['create', '--folder', '--name', 'A'], '--folder'],
    [[...CREATE, '--level', 'geheim'], '--level'],
    [[...CREATE, '--level', 'view'], '--level'],
    [[...GRANT, '--level', 'view'], '--level'],
    [[...CREATE, '--json=geheim'], '--json'],
    [[...CREATE, '--geheim'], ''],
    [[...CREATE, '--client', 'geheim'], ''],
    [[...CREATE, '--name', 'geheim'], ''],
    [[...CREATE, 'geheim'], ''],
    [['create', '{"name":"geheim"}'], ''],
    [['geheim'], ''],
    [['revoke'], '--name, --client'],
    [['revoke', '--name', 'A', '--client', 'c1'], '--name, --client'],
    [['revoke', '--client', 'c1', '--folder', '.'], '--folder'],
    [['revoke', '--client', 'ge heim'], '--client'],
    [['revoke', '--name', 'A', '--level', 'see'], ''],
    [['list', '--name', 'geheim'], '']
  ])('%j: invalid-input nennt das Flag, nie einen Wert', async (argv, flags) => {
    const { run, ask } = setup()
    expect(await run(argv)).toEqual({
      stdout: '',
      stderr: `${flags ? `Eingabe ungültig: ${flags}` : messagesFor('de').agentCli.unnamed} (invalid-input)\n`,
      exitCode: 2
    })
    expect(ask).not.toHaveBeenCalled()
  })

  it('revoke und grant finden das Token am Namen und schicken seine Kennung', async () => {
    const { run, commands } = setup(listed(row, { ...other, name: 'Anders' }), done({ ...row, server: 'on' }))
    expect(await run([...GRANT, '--level', 'see'])).toMatchObject({ stderr: '', exitCode: 0 })
    expect(commands()).toEqual([{ list: {} }, { grant: { client: 'c1', level: 'see' } }])
    const second = setup(listed(row), done({ ...row, level: 'off', server: 'on' }))
    expect(await second.run(REVOKE)).toEqual({
      stdout: `Client-Token widerrufen: Skript · ${HOME} · Aus\n`,
      stderr: '',
      exitCode: 0
    })
    expect(second.commands()).toEqual([{ list: {} }, { revoke: { client: 'c1' } }])
  })

  it('gleiche Namen: ambiguous-name mit den Kandidaten; --folder oder --client entscheidet', async () => {
    const { run, commands } = setup(listed(row, other))
    const said = await run(REVOKE)
    expect(said).toMatchObject({ stdout: '', exitCode: 2 })
    expect(said.stderr).toMatch(/\(ambiguous-name\)\nc1 .+\n-c2 .+\n$/)
    expect(commands()).toEqual([{ list: {} }])
    const byFolder = setup(listed(row, other), done({ ...other, server: 'on' }))
    await byFolder.run([...REVOKE, '--folder', '../anders'])
    expect(byFolder.commands()[1]).toEqual({ revoke: { client: '-c2' } })
    const byClient = setup(done({ ...other, server: 'on' }))
    await byClient.run(['revoke', '--client=-c2'])
    expect(byClient.commands()).toEqual([{ revoke: { client: '-c2' } }])
  })

  it('gleiche Namen: Der Rat führt weiter, denn --client ersetzt --name (REL-145)', async () => {
    const twin = { ...row, client: 'c2' }
    const said = await setup(listed(row, twin)).run([...REVOKE, '--folder', '.'])
    expect(said.stderr).toContain('statt --name')
    expect(said.stderr).toContain('--client=<Kennung>')
    const { run, commands } = setup(done({ ...twin, server: 'on' }))
    expect(await run(['revoke', '--client=c2'])).toMatchObject({ exitCode: 0 })
    expect(commands()).toEqual([{ revoke: { client: 'c2' } }])
    const { stdout } = await setup().run(['--help'])
    expect(stdout).toContain('Ein Name darf mehrfach vorkommen')
    expect(stdout).toContain('Unterordner')
  })

  it('kein Token dieses Namens: not-found, Exitcode 4', async () => {
    const { run } = setup(listed(other))
    expect(await run([...REVOKE, '--folder', '.'])).toMatchObject({
      exitCode: 4,
      stderr: 'nicht gefunden (not-found)\n'
    })
  })

  it.each([
    ['access-higher', 3],
    ['access-off', 3],
    ['request-higher', 3],
    ['level-too-high', 3],
    ['folder-not-found', 4],
    ['not-found', 4],
    ['not-loaded', 1],
    ['write-failed', 1],
    ['api-version-mismatch', 5]
  ])('ein Grund des Kerns, %s: als Wort, Exitcode %i', async (reason, exitCode) => {
    const { run } = setup({ reply: refusedReply(reason) })
    const said = await run(['grant', '--client', 'c1'])
    expect(said).toMatchObject({ stdout: '', exitCode })
    expect(said.stderr).toMatch(new RegExp(`^.+ \\(${reason}\\)\\n$`))
    expect(said.stderr).not.toMatch(new RegExp(`^${reason} `))
  })

  it('list --json: Bidi-Zeichen stehen als Escape da, der Wert bleibt (M2-14)', async () => {
    const name = 'a\u202Eb\u{E0001}\u2028'
    const { run } = setup(listed({ ...row, name }))
    const text = String((await run(['list', '--json'])).stdout)
    expect(text).toContain('a\\u202eb\\udb40\\udc01\\u2028')
    expect(text).not.toMatch(/[\p{Cf}\p{Zl}\p{Zp}]/u)
    expect(JSON.parse(text)).toMatchObject({ result: { tokens: [{ name }] } })
  })

  it('revoke-not-saved nennt den Befehl, der das Speichern wiederholt, auch nach --name (M2-12)', async () => {
    const { run } = setup(listed(row), { reply: refusedReply('revoke-not-saved') })
    const said = await run(REVOKE)
    expect(said).toMatchObject({ stdout: '', exitCode: 1 })
    expect(said.stderr).toMatch(/\(revoke-not-saved\)\n.*minimap token revoke --client=c1\n$/)
  })

  it.each([[[]], [['--json']]])(
    'create %j: Geht die Ausgabe verloren, nennt lost den Widerruf (M2-13)',
    async (more) => {
      const { run } = setup(done({ ...row, server: 'on', token: TOKEN }))
      const { lost } = await run([...CREATE, ...more])
      expect(lost).toContain('minimap token revoke --client=c1')
      expect(lost).not.toContain(TOKEN)
    }
  )

  it('ohne Kern app-not-running, bei einer fremden Antwort operation-failed', async () => {
    for (const argv of [CREATE, REVOKE, ['list']]) {
      expect((await setup().run(argv)).exitCode).toBe(5)
      expect((await setup(done({ fremd: true })).run(argv)).stderr).toContain('(operation-failed)')
    }
  })

  it('die Hilfe nennt jeden Befehl, auch ohne Terminal', async () => {
    const { run, ask } = setup()
    for (const argv of [[], ['--help'], ['create', '-h']]) {
      const { stdout, exitCode } = await run(argv, { interactive: false })
      expect(exitCode).toBe(0)
      expect(stdout).not.toContain('view')
      for (const verb of ['create', 'list', 'revoke', 'grant']) expect(stdout).toContain(`minimap token ${verb}`)
    }
    expect(ask).not.toHaveBeenCalled()
  })
})
