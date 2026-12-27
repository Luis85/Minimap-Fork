import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { parse } from 'valibot'
import { nativeOpen, nativeStart } from '@src/shared/sessions/native-provider'
import { harnessRuntime } from '@src/main/sessions/harness-runtime'
import { nativeClaudeProvider } from '@src/main/adapters/claude-native'
import type { Print } from '@src/main/adapters/claude-native/access'
import { ollamaProvider } from '@src/main/adapters/ollama/provider'
import { cliCallsOver } from '@tests/fakes/cli-calls'
import { fakeToolRegistry } from '@tests/fakes/local-tools'
import { fakeOllamaApi } from '@tests/fakes/ollama-api'
import { config, open, setup } from '../adapters/codex/test-server'
import { probe } from '../adapters/claude-native/test-protocol'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
})
afterEach(() => {
  vi.useRealTimers()
})

const expire = () => vi.advanceTimersByTime(20)
const request = parse(nativeStart, {
  sessionId: open.sessionId,
  runId: 'one',
  config,
  prompt: 'Bitte prüfen',
  references: []
})
const refused = { reason: 'time-limit' }

it('Codex verzichtet nach der verspäteten Schreibreservierung auf turn/start und gibt die Reservierung frei', async () => {
  const { provider, runtime, emit, latest } = setup(true)
  const dispose = vi.fn()
  runtime.markWriter = async () => {
    expire()
    return { dispose }
  }
  const harness = harnessRuntime(provider, vi.fn())
  try {
    expect(await provider.open(open, emit)).toHaveProperty('value')
    expect(await harness.start({ ...request, config: { ...request.config, profile: 'approval' } }, 20)).toEqual(refused)
    expect(latest().sent.some((message) => message['method'] === 'turn/start')).toBe(false)
    expect(dispose).toHaveBeenCalledOnce()
  } finally {
    harness.dispose()
    provider.dispose()
  }
})

it('Codex unterbricht einen gesendeten Turn, sobald die verspätete Bestätigung die Kennung liefert', async () => {
  const { provider, emit, latest } = setup()
  const harness = harnessRuntime(provider, vi.fn())
  try {
    await provider.open(open, emit)
    const { pipe, sent } = latest()
    const send = pipe.send.bind(pipe)
    pipe.send = (line) => {
      if (line.includes('"turn/start"')) expire()
      return send(line)
    }
    await harness.start(request, 20)
    expect(sent.filter((message) => message['method'] === 'turn/interrupt')).toMatchObject([
      { params: { turnId: 'turn', threadId: 'thread' } }
    ])
  } finally {
    harness.dispose()
    provider.dispose()
  }
})

it('Ollama übergibt nach Ablauf beim Einrichten der Werkzeuge keine Nachricht', async () => {
  const api = fakeOllamaApi()
  const chat = vi.spyOn(api, 'chat')
  const made = ollamaProvider({
    api,
    installed: async () => true,
    chat: {
      store: { read: vi.fn(), write: async () => true, remove: vi.fn() },
      files: { readText: async () => ({ reason: 'missing' }) },
      tools: async () => {
        expire()
        return fakeToolRegistry().registry
      },
      contextLength: () => 8192
    }
  })
  const provider = made.instance.native!
  const harness = harnessRuntime(provider, vi.fn())
  try {
    await provider.open(open, vi.fn())
    expect(
      await harness.start({ ...request, config: { ...request.config, model: 'qwen3:1.7b', effort: null } }, 20)
    ).toEqual(refused)
    expect(chat).not.toHaveBeenCalled()
  } finally {
    harness.dispose()
    await made.dispose()
  }
})

it('Claude startet nach Ablauf während der Zugangsprüfung keinen Druckaufruf', async () => {
  const turn = vi.fn()
  const print: Print = async (args, _options, stdout) => {
    if (!probe(args, stdout)) {
      if (args.includes('auth'))
        stdout(
          JSON.stringify({
            loggedIn: true,
            email: 'user@example.org',
            orgId: 'org',
            authMethod: 'claude.ai',
            apiProvider: 'firstParty',
            subscriptionType: 'pro'
          })
        )
      else turn()
    }
    return { exitCode: 0, stderr: '' }
  }
  let waiting = false
  const provider = nativeClaudeProvider(
    {
      id: 'linux',
      printClaude: print,
      claudeDir: () => '',
      managedSettingsDir: () => '',
      shellVariables: async () => ({})
    },
    {
      available: async () => {
        if (waiting) expire()
        return true
      },
      permissions: async () => ({})
    },
    undefined,
    undefined,
    undefined,
    cliCallsOver(print)
  )
  const harness = harnessRuntime(provider, vi.fn())
  try {
    const connection = await provider.connection()
    if (connection.state !== 'ready') throw Error('Konto nicht verfügbar')
    expect(
      await provider.open(parse(nativeOpen, { ...open, accountId: connection.accountId }), vi.fn())
    ).toHaveProperty('value')
    waiting = true
    expect(
      await harness.start({ ...request, config: { ...request.config, model: 'sonnet', effort: null } }, 20)
    ).toEqual(refused)
    expect(turn).not.toHaveBeenCalled()
  } finally {
    harness.dispose()
    provider.dispose()
  }
})
