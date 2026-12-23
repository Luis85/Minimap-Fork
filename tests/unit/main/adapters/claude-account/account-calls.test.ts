/**
 * Der Startdienst eines Kontos (mehrere-konten/04): Ordner als Eintrag des Katalogs, das erste Konto unverändert, und
 * die Zugangsprüfung vor dem Start in der Umgebung, die der Start bekommt.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { accountCalls, claudeAccounts } from '@src/main/adapters/claude-account'
import { claudeAccountId } from '@src/main/adapters/claude-account/account-id'
import { claudeCli } from '@src/main/adapters/claude-cli'
import type { AccountGate, AgentCli } from '@src/main/ports/agent-cli'
import type { StoredOverrides } from '@src/shared/cli-calls/types'
import { launchCliCalls } from '@tests/fakes/cli-calls'
import { sid } from '@tests/fakes/session-id'

const signedIn = { loggedIn: true, authMethod: 'claude.ai', apiProvider: 'firstParty' }
const known = { ...signedIn, email: 'a@example.invalid', orgId: 'org' }
const work = { folder: '/konten/arbeit', inherited: false }
const first = { folder: '/home/a/.claude', inherited: true }

/** `answer`: was `claude auth status` in der Umgebung des Aufrufs sagt. */
function harness(access: ReturnType<AccountGate['accessOf']>, answer: object = known, stored?: StoredOverrides) {
  const state = { access }
  const admit = vi.fn<AccountGate['admit']>(() => undefined)
  const cli = {
    spawn: vi.fn<AgentCli['spawn']>(async () => ({ exitCode: 0, stderr: '' })),
    run: vi.fn<NonNullable<AgentCli['run']>>(async ({ args }) => ({
      stdout: args.includes('auth') ? JSON.stringify(answer) : 'backgrounded · 0b2bcfa8',
      stderr: '',
      exitCode: 0
    })),
    terminal: vi.fn<NonNullable<AgentCli['terminal']>>(() => ({ file: 'claude', args: [], env: {}, startMarker: null }))
  }
  const calls = accountCalls(
    launchCliCalls(cli, stored),
    { accessOf: () => state.access, admit, readable: () => true },
    'claude:arbeit'
  )
  return { state, calls, cli, admit }
}

describe('Ordner des Kontos', () => {
  const auth = { values: { auth: 'present' } } as const
  const all = async ({ calls }: ReturnType<typeof harness>) => [
    await calls.start('claude.probe', auth, { deadline: 1, signal: AbortSignal.timeout(1) }, () => {}),
    await calls.run('claude.sessions', auth),
    calls.terminal('claude.terminal', {
      values: { attach: { value: ['0b2bcfa8'] } },
      input: { kind: 'argument', value: '' }
    })
  ]
  const envs = ({ cli }: ReturnType<typeof harness>) =>
    [cli.spawn, cli.run, cli.terminal].map((mock) => mock.mock.lastCall?.[0].env)

  it('ein weiteres Konto bekommt seinen Ordner auf jedem Startweg', async () => {
    const parts = harness(work)
    await all(parts)
    const env = { CLAUDE_CONFIG_DIR: '/konten/arbeit' }
    expect(envs(parts)).toEqual([env, env, env])
  })

  it('das erste Konto erbt die Umgebung unverändert', async () => {
    const parts = harness(first)
    await all(parts)
    expect(envs(parts)).toEqual([{}, {}, {}])
  })

  it('ein entferntes Konto startet nichts, auch nicht im ersten', async () => {
    const parts = harness(work)
    parts.state.access = undefined
    const missing = { reason: 'account-missing' }
    expect(await all(parts)).toEqual([missing, missing, missing])
    for (const mock of [parts.cli.spawn, parts.cli.run, parts.cli.terminal]) expect(mock).not.toHaveBeenCalled()
  })
})

describe('Zugangsprüfung vor dem Start', () => {
  afterEach(() => vi.useRealTimers())
  const start = ({ calls }: ReturnType<typeof harness>) =>
    claudeCli(calls).startInBackground({ folder: '' }, '/projekt')

  it.each([
    ['claude.background', undefined],
    ['claude.autopilot', { autoHidden: false }]
  ])('%s: prüft mit der Umgebung und dem Ordner des Starts und ohne --setting-sources', async (path, unattended) => {
    const stored: StoredOverrides = (asked) =>
      asked === path ? { env: [{ name: 'ANTHROPIC_BASE_URL', value: 'http://127.0.0.1:1' }] } : {}
    const { calls, cli } = harness(work, known, stored)
    const result = await claudeCli(calls).startInBackground(
      { folder: '', ...(unattended && { unattended }) },
      '/projekt'
    )
    expect(result.ok).toBe(true)
    const [[probe, probeOptions], [run, runOptions]] = cli.run.mock.calls as [never, never] as [
      [{ args: string[]; env: object }, { cwd: string }],
      [{ args: string[]; env: object }, { cwd: string }]
    ]
    expect(probe.args).toEqual(['auth', 'status', '--json'])
    expect(run.args).toContain('--bg')
    expect(probe.env).toEqual(run.env)
    expect(probe.env).toEqual({ CLAUDE_CONFIG_DIR: '/konten/arbeit', ANTHROPIC_BASE_URL: 'http://127.0.0.1:1' })
    expect([probeOptions.cwd, runOptions.cwd]).toEqual(['/projekt', '/projekt'])
  })

  it('gibt dem Konto die gehashte Kennung, nie die Adresse', async () => {
    const parts = harness(work)
    expect(await start(parts)).toMatchObject({ ok: true })
    expect(parts.admit).toHaveBeenCalledExactlyOnceWith('claude:arbeit', claudeAccountId(known))
    expect(claudeAccountId(known)).toMatch(/^[a-f0-9]{64}$/)
  })

  it.each([
    ['API-Schlüssel', { ...signedIn, authMethod: 'api_key', apiKeySource: 'ANTHROPIC_API_KEY' }, 'other-access'],
    ['apiKeyHelper', { ...signedIn, authMethod: 'api_key_helper' }, 'other-access'],
    ['OAuth-Token', { ...signedIn, authMethod: 'oauth_token' }, 'other-access'],
    ['abgemeldet', { loggedIn: false, authMethod: 'none' }, 'signed-out'],
    ['unlesbar', {}, 'access-unknown']
  ])('%s: startet nicht und nennt den Grund', async (_name, answer, kind) => {
    for (const access of [first, work]) {
      const parts = harness(access, answer)
      expect(await start(parts)).toMatchObject({ ok: false, failure: { kind } })
      expect(parts.cli.run).toHaveBeenCalledOnce()
      expect(parts.admit).not.toHaveBeenCalled()
    }
  })

  it('ein anderes Konto als das hinterlegte startet nicht, auch nicht beim Fortsetzen', async () => {
    const parts = harness(work)
    parts.admit.mockReturnValue('other-access')
    const refused = { ok: false, failure: { kind: 'other-access', message: 'Anderer Zugang' } }
    expect(await start(parts)).toEqual(refused)
    const id = sid('b0cd45e0-0e91-4775-ac6e-a02cfaec1cb4')
    expect(await claudeCli(parts.calls).resumeInBackground(id, '/projekt')).toEqual(refused)
    expect(parts.cli.run.mock.calls.every(([{ args }]) => args.includes('auth'))).toBe(true)
  })

  it('ohne Antwort startet nach der Frist nichts', async () => {
    vi.useFakeTimers()
    const parts = harness(work)
    parts.cli.run.mockReturnValue(new Promise(() => {}))
    const result = start(parts)
    await vi.advanceTimersByTimeAsync(15_000)
    expect(await result).toMatchObject({ ok: false, failure: { kind: 'access-unknown' } })
    expect(parts.cli.run).toHaveBeenCalledOnce()
  })
})

it('vor dem Register liest nur das erste Konto, und keins startet', () => {
  const accounts = claudeAccounts()
  const plain = launchCliCalls({ spawn: vi.fn() })
  expect(accounts.calls(plain, 'claude').admit?.('x')).toBe('account-missing')
  accounts.bind({ accessOf: () => first, admit: () => undefined, readable: () => true })
  expect(accounts.calls(plain, 'claude').admit?.('x')).toBeUndefined()
})
