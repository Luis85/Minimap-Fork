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
import { chatLines } from '@tests/fakes/ollama-server'
import { bound, config, open, setup } from '../adapters/codex/test-server'
import { probe } from '../adapters/claude-native/test-protocol'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
})
afterEach(() => {
  vi.useRealTimers()
})

const hour = 60 * 60 * 1000
const day = 24 * hour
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

it('Codex unterbricht einen bestätigten offenen Turn ohne Nutzervorgabe genau einmal nach 24 Stunden', async () => {
  const { provider, emit, allSent } = setup()
  const harness = harnessRuntime(provider, vi.fn())
  const interrupts = () => allSent().filter((message) => message['method'] === 'turn/interrupt')
  try {
    expect(await provider.open(open, emit)).toHaveProperty('value')
    expect(await harness.start(request)).toEqual({ value: true })
    expect(allSent().filter((message) => message['method'] === 'turn/start')).toHaveLength(1)
    await vi.advanceTimersByTimeAsync(day - 1)
    expect(interrupts()).toEqual([])
    expect(harness.timedOut(request.runId)).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    expect(interrupts()).toMatchObject([{ params: bound }])
    expect(harness.timedOut(request.runId)).toBe(true)
  } finally {
    harness.dispose()
    provider.dispose()
  }
})

const ollamaRequest = { ...request, config: { ...request.config, model: 'qwen3:1.7b', effort: null } }

function makeOllama(api: ReturnType<typeof fakeOllamaApi>, preparing?: () => void) {
  return ollamaProvider({
    api,
    installed: async () => true,
    chat: {
      store: { read: vi.fn(), write: async () => true, remove: vi.fn() },
      files: { readText: async () => ({ reason: 'missing' }) },
      tools: async () => {
        preparing?.()
        return fakeToolRegistry().registry
      },
      contextLength: () => 8192
    }
  })
}

it('Ollama übergibt nach Ablauf beim Einrichten der Werkzeuge keine Nachricht', async () => {
  const api = fakeOllamaApi()
  const chat = vi.spyOn(api, 'chat')
  const made = makeOllama(api, expire)
  const provider = made.instance.native!
  const harness = harnessRuntime(provider, vi.fn())
  try {
    await provider.open(open, vi.fn())
    expect(await harness.start(ollamaRequest, 20)).toEqual(refused)
    expect(chat).not.toHaveBeenCalled()
  } finally {
    harness.dispose()
    await made.dispose()
  }
})

it('Ollama bricht einen offenen /api/chat-Stream ohne Nutzervorgabe genau einmal nach 24 Stunden ab', async () => {
  const api = fakeOllamaApi({ script: () => ({ lines: chatLines({ text: ['Anfang'], done: false }), hold: true }) })
  const chat = vi.spyOn(api, 'chat')
  const made = makeOllama(api)
  const provider = made.instance.native!
  const interrupt = vi.spyOn(provider, 'interrupt')
  const harness = harnessRuntime(provider, vi.fn())
  try {
    expect(await provider.open(open, vi.fn())).toHaveProperty('value')
    expect(await harness.start(ollamaRequest)).toEqual({ value: true })
    await vi.advanceTimersByTimeAsync(0)
    expect(chat).toHaveBeenCalledOnce()
    const signal = chat.mock.calls[0]![1]
    await vi.advanceTimersByTimeAsync(day - 1)
    expect(signal.aborted).toBe(false)
    expect(interrupt).not.toHaveBeenCalled()
    expect(harness.timedOut(request.runId)).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    expect(interrupt).toHaveBeenCalledOnce()
    expect(signal.aborted).toBe(true)
    expect(harness.timedOut(request.runId)).toBe(true)
  } finally {
    harness.dispose()
    await made.dispose()
  }
})

function claudeProvider(turn: Print, waiting = () => false) {
  const print: Print = async (args, options, stdout) => {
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
      else return turn(args, options, stdout)
    }
    return { exitCode: 0, stderr: '' }
  }
  return nativeClaudeProvider(
    {
      id: 'linux',
      printClaude: print,
      claudeDir: () => '',
      managedSettingsDir: () => '',
      shellVariables: async () => ({})
    },
    {
      available: async () => {
        if (waiting()) expire()
        return true
      },
      permissions: async () => ({})
    },
    undefined,
    undefined,
    undefined,
    cliCallsOver(print)
  )
}

async function openClaude(provider: ReturnType<typeof claudeProvider>) {
  const connection = await provider.connection()
  if (connection.state !== 'ready') throw Error('Konto nicht verfügbar')
  expect(await provider.open(parse(nativeOpen, { ...open, accountId: connection.accountId }), vi.fn())).toHaveProperty(
    'value'
  )
}
const claudeRequest = { ...request, config: { ...request.config, model: 'sonnet', effort: null } }
const init =
  JSON.stringify({ type: 'system', subtype: 'init', session_id: open.sessionId, tools: [], mcp_servers: [] }) + '\n'

it('Claude startet nach Ablauf während der Zugangsprüfung keinen Druckaufruf', async () => {
  const turn = vi.fn<Print>()
  let waiting = false
  const provider = claudeProvider(turn, () => waiting)
  const harness = harnessRuntime(provider, vi.fn())
  try {
    await openClaude(provider)
    waiting = true
    expect(await harness.start(claudeRequest, 20)).toEqual(refused)
    expect(turn).not.toHaveBeenCalled()
  } finally {
    harness.dispose()
    provider.dispose()
  }
})

it.each([
  { limit: hour, duration: hour },
  { limit: 100, duration: 100 },
  { limit: undefined, duration: 24 * hour },
  { limit: 48 * hour, duration: 24 * hour }
])('Claude überlässt die Zeitgrenze ($limit ms) dem Harness', async ({ limit, duration }) => {
  const aborted = vi.fn()
  const turn = vi.fn<Print>(async (_args, options, stdout) => {
    stdout(init)
    await new Promise<void>((resolve) =>
      options.signal.addEventListener(
        'abort',
        () => {
          aborted()
          resolve()
        },
        { once: true }
      )
    )
    return { reason: 'canceled' }
  })
  const provider = claudeProvider(turn)
  const runtime = harnessRuntime(provider, vi.fn())
  try {
    await openClaude(provider)
    expect(await runtime.start(claudeRequest, limit)).toEqual({ value: true })
    expect(turn.mock.calls[0]?.[1].deadline).toBe('harness')
    await vi.advanceTimersByTimeAsync(duration - 1)
    expect(aborted).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    expect(aborted).toHaveBeenCalledOnce()
    expect(runtime.timedOut(request.runId)).toBe(true)
  } finally {
    runtime.dispose()
    provider.dispose()
  }
})

it('begrenzt Claude ohne Harness weiterhin auf 30 Minuten', async () => {
  const turn = vi.fn<Print>(async (_args, _options, stdout) => {
    stdout(init)
    return { exitCode: 0, stderr: '' }
  })
  const provider = claudeProvider(turn)
  try {
    await openClaude(provider)
    const before = Date.now()
    expect(await provider.start(claudeRequest)).toEqual({ value: true })
    const deadline = turn.mock.calls[0]?.[1].deadline
    expect(deadline).toBeGreaterThanOrEqual(before + hour / 2)
    expect(deadline).toBeLessThanOrEqual(Date.now() + hour / 2)
  } finally {
    provider.dispose()
  }
})
