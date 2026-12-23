import { chmodSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { skipAllIf } from '@tests/support/skip'
import { withoutForeignSession } from '@src/main/adapters/platform/foreign-session'
import { createLinuxPlatform } from '@src/main/adapters/platform/linux'
import { createMacPlatform } from '@src/main/adapters/platform/darwin'
import type { DirectRun, LoginShell } from '@src/main/adapters/platform/unix'
import { claudeEnvironment } from '@src/main/adapters/platform/win32-launch'
import { launchEnvironment } from '@src/shared/cli-calls/environment'
import { PROBE_PATHS } from '@src/shared/cli-calls/overrides'

// Die Kennungen einer fremden Claude-Code-Session (security/11) fehlen in jeder Umgebung, mit der Minimap `claude`
// startet; Anmeldung beim Anbieter und Minimaps eigene Variablen bleiben. Die Suite kann selbst in einer Session von
// Claude Code laufen, darum setzt jeder Test alle Namen ausdrücklich.

const FOREIGN = {
  CLAUDECODE: '1',
  CLAUDE_CODE_ENTRYPOINT: 'cli',
  CLAUDE_CODE_SESSION_ID: 'fremde-session',
  CLAUDE_CODE_MESSAGING_SOCKET: '/tmp/fremd.sock',
  CLAUDE_CODE_MESSAGING_TOKEN: 'fremdes-token'
}
/** Anmeldung, Endpunkt und Proxy: Das alles braucht `claude` weiter. */
const KEPT = {
  ANTHROPIC_API_KEY: 'schluessel',
  ANTHROPIC_BASE_URL: 'https://gateway.example',
  CLAUDE_CONFIG_DIR: '/daten/claude',
  CLAUDE_CODE_USE_BEDROCK: '1',
  CLAUDE_CODE_OAUTH_TOKEN: 'anmeldung',
  HTTPS_PROXY: 'http://proxy.example:8080'
}
/** Was `withAgentEnvironment` beim Start dazugibt. */
const OWN = { MINIMAP_MCP_TOKEN: 'mm_test', MINIMAP_MCP_PORT: '47615' }

const ok = (stdout = '') => ({ stdout, stderr: '', exitCode: 0 })
const lines = (env: Record<string, string>, end: string) =>
  Object.entries(env)
    .map(([name, value]) => `${name}=${value}${end}`)
    .join('')

function expectClean(env: Record<string, string | undefined>, kept: Record<string, string> = KEPT): void {
  for (const name of Object.keys(FOREIGN)) expect(env, name).not.toHaveProperty(name)
  expect(env).toMatchObject(kept)
}

beforeEach(() => {
  for (const [name, value] of Object.entries({ ...FOREIGN, ...KEPT })) vi.stubEnv(name, value)
})
afterEach(() => vi.unstubAllEnvs())

describe('Windows', () => {
  it('claudeEnvironment: aus der Umgebung der App, für Terminal, claude --bg und Pipes', () => {
    expectClean(claudeEnvironment())
  })

  it('in jeder Schreibweise der Namen', () => {
    const lower = Object.fromEntries(Object.entries(FOREIGN).map(([name, value]) => [name.toLowerCase(), value]))
    expect(Object.keys(claudeEnvironment({ ...lower, Path: 'C:\\bin' })).sort()).toEqual([
      'COLORTERM',
      'FORCE_HYPERLINK',
      'Path',
      'TERM'
    ])
  })
})

describe.each([
  ['macOS', (shell: LoginShell, direct: DirectRun) => createMacPlatform(shell, direct)],
  ['Linux', (shell: LoginShell, direct: DirectRun) => createLinuxPlatform(shell, direct, '/bin/bash')]
])('%s', (_name, create) => {
  const direct = vi.fn<DirectRun>(async () => ok())
  /** Eine Login-Shell, die alles Geerbte wieder ausgibt. */
  const shell: LoginShell = async () =>
    ok(`claude: command\n\0/opt/claude\n\0${lines({ ...FOREIGN, ...KEPT, TERM: 'screen' }, '\0')}`)

  it('direkt gestartet: claude --bg und Terminal ohne das, was die Login-Shell ausgab', async () => {
    const platform = create(shell, direct)
    await platform.runClaude(['--bg'], { env: OWN })
    const env = direct.mock.lastCall![2]
    expectClean(env, { ...KEPT, ...OWN, TERM: 'screen' })
    expectClean(platform.claudeTerminal(['attach', 'abc']).env, { ...KEPT, TERM: 'screen' })
  })

  it('Terminal über die Login-Shell: Sie erbt die Kennungen nicht', () => {
    vi.stubEnv('TERM', 'screen')
    const terminal = create(shell, direct).claudeTerminal(['attach', 'abc'])
    expect(terminal.startMarker).not.toBeNull()
    expectClean(terminal.env, { ...KEPT, TERM: 'screen' })
  })
})

describe('Linux: die echte bash als Login-Shell', () => {
  skipAllIf(process.platform !== 'linux', 'nur unter Linux: startet die bash des Systems')
  let home: string
  beforeEach(() => {
    home = mkdtempSync(join(tmpdir(), 'minimap-fremd-'))
    vi.stubEnv('HOME', home)
  })
  afterEach(() => rmSync(home, { recursive: true, force: true }))

  /** Die Umgebung, die `claude` wirklich bekam: Es gibt sie mit `env` aus. */
  async function environmentOf(profile: string): Promise<Record<string, string>> {
    writeFileSync(join(home, '.bash_profile'), profile)
    const { stdout } = await createLinuxPlatform(undefined, undefined, '/bin/bash').runClaude(['--bg'], { env: OWN })
    return Object.fromEntries(
      stdout
        .split('\n')
        .filter((line) => line.includes('='))
        .map((line) => [line.slice(0, line.indexOf('=')), line.slice(line.indexOf('=') + 1)])
    )
  }

  it('claude als Funktion läuft in der Shell, ohne die Kennungen', async () => {
    expectClean(await environmentOf('claude() { env; }\n'), { ...KEPT, ...OWN })
  })

  it('claude als Programm startet direkt, auch wenn eine Startdatei eine Kennung setzt', async () => {
    writeFileSync(join(home, 'claude'), '#!/bin/sh\nenv\n')
    chmodSync(join(home, 'claude'), 0o755)
    const profile = `export PATH="${home}:/usr/bin:/bin"\nexport CLAUDE_CODE_SESSION_ID=aus-der-startdatei\n`
    expectClean(await environmentOf(profile), { ...KEPT, ...OWN })
  })
})

it('withoutForeignSession: unter Windows in jeder Schreibweise, sonst genau', () => {
  const base = { claudecode: '1', CLAUDE_CODE_MESSAGING_TOKEN: 'x', PATH: '/bin' }
  expect(withoutForeignSession(base, 'win32')).toEqual({ PATH: '/bin' })
  expect(withoutForeignSession(base, 'linux')).toEqual({ claudecode: '1', PATH: '/bin' })
})

it('die Proben von claude (--version, --help) erben sie nicht', () => {
  const env = launchEnvironment({ path: PROBE_PATHS.claude, env: OWN }, process.env)
  expectClean(env, { CLAUDE_CONFIG_DIR: KEPT.CLAUDE_CONFIG_DIR, ...OWN })
})
