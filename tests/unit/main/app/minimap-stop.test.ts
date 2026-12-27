/** `minimap stop` in der CLI (agenten-zugriff/33, ADR 0059): nur am Terminal, jeder Grund mit Wort und Exitcode. */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { runMinimapCli, type MinimapCliRun } from '@src/main/app/minimap-cli'
import type { AgentDoorClient } from '@src/main/ports/agent-api-door'
import { AGENT_API_VERSION } from '@src/shared/agent-api/define-operation'
import { doorStopping, refusedReply } from '@src/shared/agent-api/door-frames'
import { CORE_HELD_REASONS } from '@src/shared/agent-api/own-commands'
import { cliWordsOf } from '@src/shared/agent-api/cli-face'

afterEach(() => vi.useRealTimers())

type Asked = Awaited<ReturnType<AgentDoorClient['ask']>>

/** Die Tür antwortet der Reihe nach, zuletzt immer dasselbe; `run` ruft `minimap stop` an einem Terminal. */
function setup(...answers: Asked[]) {
  const ask = vi.fn<AgentDoorClient['ask']>(async () => (answers.length > 1 ? answers.shift() : answers[0])!)
  const elsewhere = vi.fn<AgentDoorClient['ask']>()
  const launch = vi.fn()
  const run = (argv: string[] = ['stop'], over: Partial<MinimapCliRun> = {}) =>
    runMinimapCli({
      argv,
      env: { MINIMAP_LANGUAGE: 'de' },
      cwd: '/',
      locale: 'de-DE',
      interactive: true,
      door: { ask: elsewhere },
      serve: {
        linuxRoot: false,
        launcher: { launch },
        door: { ask },
        signals: process,
        say: { out: () => {}, error: () => {} }
      },
      ...over
    })
  return { run, ask, elsewhere, launch }
}

const gone: Asked = { reason: 'app-not-running' }
const ends: Asked = { reply: doorStopping() }

describe('minimap stop', () => {
  it('bittet die Tür des Profils und meldet das Ende erst, wenn sie zu ist', async () => {
    const { run, ask, elsewhere, launch } = setup(ends, { reply: {} }, { reason: 'no-answer' }, gone)
    expect(await run()).toEqual({ stdout: 'Kern beendet\n', stderr: '', exitCode: 0 })
    expect(ask).toHaveBeenCalledTimes(4)
    expect(ask.mock.calls[0]?.[0]).toEqual({ apiVersion: AGENT_API_VERSION, stop: {} })
    expect(elsewhere).not.toHaveBeenCalled()
    expect(launch).not.toHaveBeenCalled()
  })

  it('ohne laufenden Kern: app-not-running, Exitcode 5', async () => {
    expect(await setup(gone).run()).toMatchObject({ stdout: '', exitCode: 5 })
  })

  it.each([...CORE_HELD_REASONS, 'start-pending', 'not-served'])(
    '%s: der Grund als Wort, Exitcode 1',
    async (reason) => {
      const { run, ask } = setup({ reply: refusedReply(reason) })
      const word = cliWordsOf('de').reasons[reason]
      expect(word).toBeDefined()
      expect(await run()).toEqual({ stdout: '', stderr: `${word} (${reason})\n`, exitCode: 1 })
      expect(ask).toHaveBeenCalledOnce()
    }
  )

  it('bleibt die Tür offen, sagt er, dass der Kern noch nicht zu Ende ist', async () => {
    vi.useFakeTimers()
    const { run } = setup(ends, { reply: {} })
    const done = run()
    await vi.advanceTimersByTimeAsync(31_000)
    expect(await done).toEqual({ stdout: '', stderr: 'Kern noch nicht beendet (stop-timeout)\n', exitCode: 1 })
  })

  it('ohne interaktives Terminal fragt er die Tür nie (Exitcode 3)', async () => {
    const { run, ask } = setup(ends)
    expect(await run(['stop'], { interactive: false })).toEqual({
      stdout: '',
      stderr: 'nur an einem Terminal möglich (no-terminal)\n',
      exitCode: 3
    })
    expect(ask).not.toHaveBeenCalled()
  })

  it('in einer Session von Minimap fragt er sie nie, auch nicht am Terminal; ein Client-Token stört nicht', async () => {
    const { run, ask } = setup(ends, gone)
    const token = `mma_${'a'.repeat(43)}`
    const env = { MINIMAP_LANGUAGE: 'de', MINIMAP_AGENT_TOKEN: token }
    const said = await run(['stop'], { env })
    expect(said).toEqual({
      stdout: '',
      stderr: 'in einer Session von Minimap nicht möglich (session-token)\n',
      exitCode: 3
    })
    expect(ask).not.toHaveBeenCalled()
    const client = { MINIMAP_LANGUAGE: 'de', MINIMAP_CLIENT_TOKEN: `mmc_${'a'.repeat(43)}`, MINIMAP_AGENT_TOKEN: '' }
    expect((await run(['stop'], { env: client })).exitCode).toBe(0)
  })

  it('nimmt keine Angaben an, und die Hilfe nennt ihn', async () => {
    const { run, ask } = setup(gone)
    expect((await run(['stop', '--force'])).exitCode).toBe(2)
    expect((await run(['stop', '--help'])).stdout).toContain('Aufruf: minimap stop')
    expect(ask).not.toHaveBeenCalled()
    const help = await run(['--help'], { door: { ask: async () => gone } })
    expect(help.stdout).toMatch(/\n {2}stop +Kern aus „minimap serve“ beenden/)
  })

  it('ohne serve kennt das Programm ihn nicht (Minimap ecs)', async () => {
    const said = await runMinimapCli({ argv: ['stop'], env: {}, cwd: '/', locale: 'de-DE', door: { ask: vi.fn() } })
    expect(said).toMatchObject({ exitCode: 2, stderr: expect.stringContaining('unknown-operation') })
  })
})
