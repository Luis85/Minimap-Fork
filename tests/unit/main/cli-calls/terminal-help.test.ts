/**
 * Zusatzargumente für die PTY (`claude.terminal`) gegen `claude --help` (cli-aufrufe/08, Review): Vor dem Start fragt
 * der Dienst die Hilfe (`terminalReady`, zwischengespeichert), damit ein vertipptes Flag `flag-unknown` ist, bevor die
 * PTY startet. Ohne lesbare Hilfe gilt „nicht prüfbar“ wie bisher.
 */
import { describe, expect, it, vi } from 'vitest'
import { createCliCalls } from '@src/main/cli-calls'
import type { AgentCli } from '@src/main/ports/agent-cli'
import { claudePrograms } from '@tests/fakes/programs'
import type { PathOverrides } from '@src/shared/cli-calls/types'

const options = { deadline: Date.now() + 60_000, signal: new AbortController().signal }
const attach = { values: { attach: { value: ['0b2bcfa8'] } }, input: { kind: 'argument', value: '' } } as const

function world(extra: readonly string[], help = 'Usage: claude [options]\n  --add-dir <dirs>\n') {
  const spawn = vi.fn<AgentCli['spawn']>(async (plan, _options, stdout) => {
    if (plan.args.includes('--help')) stdout(help)
    return { exitCode: 0, stderr: '' }
  })
  const terminal = vi.fn<NonNullable<AgentCli['terminal']>>((plan) => ({
    file: 'claude',
    args: [...plan.args],
    env: {},
    startMarker: null
  }))
  const stored = (path: string): PathOverrides => (path === 'claude.terminal' ? { extra } : {})
  const programs = claudePrograms({
    printClaude: (args, { stdin }, stdout) =>
      spawn({ path: 'claude.probe', provider: 'claude', mode: 'run', args, env: {}, stdin }, options, stdout)
  })
  return { calls: createCliCalls({ spawn, terminal }, stored, undefined, programs), spawn, terminal }
}

describe('Zusätze im Terminal gegen claude --help', () => {
  it('ein unbekanntes Flag ist vor dem Start flag-unknown', async () => {
    const { calls, terminal } = world(['--erfunden'])
    const ready = await calls.terminalReady('claude.terminal')
    expect(calls.terminal('claude.terminal', attach, ready)).toEqual({ reason: 'flag-unknown' })
    expect(terminal).not.toHaveBeenCalled()
  })

  it('ein bekanntes startet; die Hilfe wird nicht bei jedem Start neu gefragt', async () => {
    const { calls, spawn } = world(['--add-dir', '../docs'])
    await calls.terminalReady('claude.terminal')
    const ready = await calls.terminalReady('claude.terminal')
    expect(calls.terminal('claude.terminal', attach, ready)).toMatchObject({
      args: expect.arrayContaining(['--add-dir'])
    })
    expect(spawn).toHaveBeenCalledTimes(1)
  })

  it('ohne Zusätze fragt er keine Hilfe; ohne lesbare Hilfe nicht prüfbar', async () => {
    const plain = world([])
    expect(plain.calls.terminalReady('claude.terminal')).toBeUndefined()
    expect(plain.spawn).not.toHaveBeenCalled()
    const unreadable = world(['--erfunden'], '')
    const ready = await unreadable.calls.terminalReady('claude.terminal')
    expect(unreadable.calls.terminal('claude.terminal', attach, ready)).not.toHaveProperty('reason')
  })
})
