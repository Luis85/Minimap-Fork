/** Der Startdienst eines Kontos (mehrere-konten/04): Ordner als Eintrag des Katalogs, das erste Konto unverändert. */
import { describe, expect, it, vi } from 'vitest'
import { accountCalls, type AccountAccess } from '@src/main/cli-calls/account-calls'
import type { AgentCli } from '@src/main/ports/agent-cli'
import { launchCliCalls } from '@tests/fakes/cli-calls'

function harness(access: AccountAccess | undefined) {
  const state = { access }
  const cli = {
    spawn: vi.fn<AgentCli['spawn']>(async () => ({ exitCode: 0, stderr: '' })),
    run: vi.fn<NonNullable<AgentCli['run']>>(async () => ({ stdout: '', stderr: '', exitCode: 0 })),
    terminal: vi.fn<NonNullable<AgentCli['terminal']>>(() => ({ file: 'claude', args: [], env: {}, startMarker: null }))
  }
  const calls = accountCalls(launchCliCalls(cli), () => state.access)
  const auth = { values: { auth: 'present' } } as const
  const all = async () => [
    await calls.start('claude.probe', auth, { deadline: 1, signal: AbortSignal.timeout(1) }, () => {}),
    await calls.run('claude.sessions', auth),
    calls.terminal('claude.terminal', {
      values: { attach: { value: ['0b2bcfa8'] } },
      input: { kind: 'argument', value: '' }
    })
  ]
  const envs = () => [cli.spawn, cli.run, cli.terminal].map((mock) => mock.mock.lastCall?.[0].env)
  return { state, all, envs, cli }
}

describe('Startdienst eines Kontos', () => {
  it('ein weiteres Konto bekommt seinen Ordner auf jedem Startweg', async () => {
    const { all, envs } = harness({ folder: '/konten/arbeit', inherited: false })
    await all()
    const env = { CLAUDE_CONFIG_DIR: '/konten/arbeit' }
    expect(envs()).toEqual([env, env, env])
  })

  it('das erste Konto erbt die Umgebung unverändert', async () => {
    const { all, envs } = harness({ folder: '/home/a/.claude', inherited: true })
    await all()
    expect(envs()).toEqual([{}, {}, {}])
  })

  it('ein entferntes Konto startet nichts, auch nicht im ersten', async () => {
    const { state, all, cli } = harness({ folder: '/konten/arbeit', inherited: false })
    state.access = undefined
    const missing = { reason: 'account-missing' }
    expect(await all()).toEqual([missing, missing, missing])
    expect([cli.spawn, cli.run, cli.terminal].map((mock) => mock.mock.calls.length)).toEqual([0, 0, 0])
  })
})
