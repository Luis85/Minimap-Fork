/** Claude je Konto auf einer Plattform (mehrere-konten/04): Ordner, Kennung und Anmeldung eines weiteren Kontos. */
import { expect, it, vi } from 'vitest'
import { claudeAccounts } from '@src/main/adapters/claude-account'
import { claudeAgentsOn, quotaParts } from '@src/main/app/claude-host-parts'
import { nativeClaudeProvider } from '@src/main/adapters/claude-native'
import { claudeAgentCli } from '@src/main/adapters/platform/agent-cli'
import { createCliCalls } from '@src/main/cli-calls'
import type { HostPlatform } from '@src/main/ports/host-platform'
import { absolutePath } from '@src/shared/brands'
import { turnInputSchema } from '@src/shared/agent-provider'
import { parse } from 'valibot'
import { sid } from '@tests/fakes/session-id'

const account = { id: 'claude:8d5f3b8e-6a3c-4f43-9d0b-0f6f8f5a1c11', folder: '/konten/arbeit' } as never
const id = 'claude:8d5f3b8e-6a3c-4f43-9d0b-0f6f8f5a1c11'

/** `login`: was die CLI über die Anmeldung sagt. */
function setup(login: object = {}) {
  const status = JSON.stringify({
    loggedIn: true,
    authMethod: 'claude.ai',
    apiProvider: 'firstParty',
    email: 'a@b.invalid',
    orgId: 'o',
    ...login
  })
  const runClaude = vi.fn(async (args: readonly string[], _options?: { env?: object; cwd?: string }) => ({
    stdout: args.includes('auth') ? status : 'backgrounded · 0b2bcfa8',
    stderr: '',
    exitCode: 0
  }))
  const printClaude = vi.fn(async (args: readonly string[], _options: unknown, stdout: (text: string) => void) => {
    if (args.includes('auth')) stdout(status)
    return { exitCode: 0, stderr: '' }
  })
  const platform = {
    id: 'linux',
    runClaude,
    printClaude,
    claudeDir: () => '/home/a/.claude',
    managedSettingsDir: () => '/gibt-es-nicht',
    desktopSessionsDirs: () => [],
    shellVariables: async () => ({ CLAUDE_CONFIG_DIR: '/aus/der/shell' })
  } as unknown as HostPlatform
  const accounts = claudeAccounts()
  const admit = vi.fn(() => undefined)
  accounts.bind({
    accessOf: (key) => (key === id ? { folder: '/konten/arbeit', inherited: false } : { folder: '', inherited: true }),
    admit,
    reachable: async () => true,
    readable: () => () => true
  })
  const agentOf = claudeAgentsOn(platform, {
    accounts,
    environment: () => ({}),
    log: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
    watcher: {} as never,
    stored: undefined,
    branches: async () => ({}) as never,
    promptText: undefined,
    programs: undefined
  })
  return { platform, accounts, runClaude, printClaude, agentOf }
}
const input = { folder: '', name: '', prompt: 'Los' }

it('prüft und startet ein weiteres Konto mit seinem Ordner und im Ordner der Session', async () => {
  const { agentOf, runClaude } = setup()
  const agent = agentOf(account)
  expect(agent.id).toBe(id)
  expect(await agent.sessions.startInBackground(input, '/repo')).toMatchObject({ ok: true })
  expect(runClaude.mock.calls.map(([args]) => args.includes('auth'))).toEqual([true, false])
  for (const [, options] of runClaude.mock.calls)
    expect(options).toMatchObject({ cwd: '/repo', env: { CLAUDE_CONFIG_DIR: '/konten/arbeit' } })
  expect(runClaude.mock.calls[0]?.[0]).not.toContain('--setting-sources')
})

it('startet im ersten Konto ohne die Variable (D12)', async () => {
  const { agentOf, runClaude } = setup()
  expect(await agentOf().sessions.startInBackground(input, '/repo')).toMatchObject({ ok: true })
  expect(JSON.stringify(runClaude.mock.calls)).not.toContain('CLAUDE_CONFIG_DIR')
})

const turnOf = () =>
  parse(turnInputSchema, {
    cwd: absolutePath('/repo'),
    ...{ threadId: 't', agentId: 'a', deliveryId: 'd', runId: 'r', prompt: 'Los', capabilityProfile: 'read-only' },
    session: { kind: 'new', id: sid('e27bedb3-e7c3-49ad-b11b-a1a8435f1072') },
    deadline: Date.now() + 60_000
  })
/** Startet einen Turn; nennt seine Fehlergründe und ob außer der Anmeldung ein Prozess lief. */
async function turn({ agentOf, printClaude }: ReturnType<typeof setup>, place?: never) {
  const reasons = []
  for await (const event of agentOf(place).turns!.startTurn(turnOf(), new AbortController().signal))
    if (event.kind === 'failure') reasons.push(event.reason)
  return { reasons, ran: printClaude.mock.calls.some(([args]) => !args.includes('auth')) }
}

it.each(
  ['api_key', 'api_key_helper', 'oauth_token', 'third_party'].flatMap((method) => [
    { method, place: undefined, name: 'erstes Konto' },
    { method, place: account, name: 'weiteres Konto' }
  ])
)('startet mit $method Hintergrund und Turn, $name (D14)', async ({ method, place }) => {
  const parts = setup({ authMethod: method, email: null, orgId: null })
  expect(await parts.agentOf(place).sessions.startInBackground(input, '/repo')).toMatchObject({ ok: true })
  expect((await turn(parts, place)).ran).toBe(true)
})

it('startet abgemeldet keinen Turn, wohl aber eine Session des Nutzers', async () => {
  const parts = setup({ loggedIn: false })
  expect(await parts.agentOf().sessions.startInBackground(input, '/repo')).toMatchObject({ ok: true })
  expect(await turn(parts)).toEqual({ reasons: ['signed-out'], ran: false })
})

it('startet einen Turn auch, wenn die Anmeldung nicht lesbar ist', async () => {
  expect((await turn(setup({ loggedIn: 'kaputt' }))).ran).toBe(true)
})

it('führt den Chat eines weiteren Kontos unter dessen Instanz', () => {
  const { platform } = setup()
  const chat = nativeClaudeProvider({ ...platform, instanceId: id })
  expect(chat.id).toBe(id)
  expect(nativeClaudeProvider(platform).id).toBe('claude')
  chat.dispose()
})

it('fragt das Kontingent je Konto in dessen Ordner, im ersten ohne die Variable (mehrere-konten/09)', async () => {
  const { platform, accounts, printClaude } = setup()
  const calls = createCliCalls(claudeAgentCli(platform))
  const parts = quotaParts(accounts)
  const signal = new AbortController().signal
  const [first] = parts.accountQuotas(calls)
  expect(first?.id).toBe('claude')
  await first?.read(signal)
  expect(JSON.stringify(printClaude.mock.calls)).not.toContain('CLAUDE_CONFIG_DIR')
  printClaude.mockClear()
  await parts.furtherQuota(id, calls).read(signal)
  // Erst die Anmeldung, dann das Kontingent.
  expect(printClaude).toHaveBeenCalledTimes(2)
  for (const [, options] of printClaude.mock.calls)
    expect(options).toMatchObject({ env: { CLAUDE_CONFIG_DIR: '/konten/arbeit' } })
})
