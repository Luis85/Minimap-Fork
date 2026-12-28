/** E42: Der echte Baum des mitgelieferten Agenten, die Kontowahl und der Harness bis zum Fake-Anbieter. */
import { onTestFinished, expect, it, vi } from 'vitest'
import { parse } from 'valibot'
import { createAgentRuntime } from '@src/main/agents'
import { storedFile } from '@src/main/adapters/app-data/call-files'
import { APP_FILES } from '@src/main/ports/app-data'
import type { AgentTurns } from '@src/main/ports/agent-provider'
import { accountTurns, createProviderPolicy } from '@src/main/providers'
import { createSessionRegister, prepareSingle, singleRun } from '@src/main/sessions'
import { catalogueTexts } from '@src/shared/prompts/text-of'
import type { HarnessRules } from '@src/shared/sessions/harness-rules'
import { instanceId } from '@src/shared/sessions/provider-target'
import { memoryAppData } from '@tests/fakes/app-data'
import type { AgentChats, AgentChatReply } from '@src/main/ports/agent-chats'
import { shippedAgent } from '@src/shared/agents/shipped'
import { absolutePath } from '@src/shared/brands'
import { memoryFiles } from '@tests/fakes/memory-files'

const ROOT = absolutePath('/projects/demo')

const account = parse(instanceId, 'claude')
const message = { chat: 'c1', id: 'm1', text: 'Frage Vertraulich' }
const mask = { limits: {}, patterns: ['Vertraulich'] }

async function setup(rules: HarnessRules, connected = true, pending = [message]) {
  const log = { error: vi.fn() }
  const replies: (AgentChatReply & { agentId: string })[] = []
  const chats: AgentChats = {
    rootOf: async () => ROOT,
    open: async () => pending,
    reply: async (_root, agentId, reply) => {
      replies.push({ ...reply, agentId })
      return { ok: true }
    },
    paused: async () => () => false,
    halt: async () => ({ chats: [] }),
    follow: () => ({ dispose: vi.fn() })
  }
  const file = storedFile(memoryAppData().appData, APP_FILES.sessionRegister)
  const book = createSessionRegister(file, log, Date.now, undefined, () => rules)
  const policy = createProviderPolicy(
    () => [],
    'posix',
    account,
    undefined,
    undefined,
    undefined,
    undefined,
    (source, id, cwd, environment) => singleRun(book, source, id, cwd, undefined, environment),
    prepareSingle(book.rules)
  )
  const received = vi.fn<(prompt: string, signal: AbortSignal) => void>()
  const turns: AgentTurns = {
    async *startTurn(input, signal) {
      received(input.prompt, signal)
      yield { kind: 'session-bound', sessionId: input.session.id }
      if (!signal.aborted)
        await new Promise<void>((done) => signal.addEventListener('abort', () => done(), { once: true }))
      yield { kind: 'failure', reason: 'canceled' }
    }
  }
  let id = 0
  const runtime = createAgentRuntime({
    chats: () => chats,
    files: memoryFiles({ 'README.md': '# Demo' }),
    journalName: async () => 'j1',
    operations: { read: async () => ({ text: 'Board' }) },
    thoughts: {
      connected: async () => (connected ? true : { reason: 'signed-out' }),
      turns: accountTurns({ of: () => account }, () => ({ turns }), policy, 'thought'),
      reserve: () => ({ dispose: vi.fn() }),
      access: () => undefined,
      promptText: catalogueTexts('de')
    },
    definitions: () => [shippedAgent],
    activation: () => undefined,
    changed: vi.fn(),
    now: Date.now,
    uuid: () => `00000000-0000-4000-8000-${String(++id).padStart(12, '0')}`,
    log
  })
  onTestFinished(() => {
    runtime.dispose()
    book.dispose()
  })
  runtime.environmentOpened(ROOT)
  await vi.waitFor(() => expect(received.mock.calls.length + replies.length).toBe(1))
  return { runtime, book, received, replies }
}

it('schwärzt den Gedanken vor dem Modell und führt den Stopp des Nutzers aus', async () => {
  const { runtime, book, received } = await setup(mask)
  const [prompt, signal] = received.mock.calls[0]!
  expect(prompt).toContain('Frage')
  expect(prompt).not.toContain('Vertraulich')
  expect(signal.aborted).toBe(false)
  expect(runtime.stop(ROOT, { agent: 'assistant', chat: message.chat, message: message.id })).toBe(true)
  expect(signal.aborted).toBe(true)
  await vi.waitFor(() =>
    expect(book.snapshot().records).toMatchObject([{ origin: { singleTurn: 'thought' }, reason: 'stopped' }])
  )
  const [row] = book.snapshot().records
  expect(book.evaluations(row!)).toMatchObject([{ result: 'interrupted', interventions: ['redacted'], limits: [] }])
})

it('lehnt einen vom Baum beschlossenen Gedanken vor dem Modell ab, wenn die Kostengrenze nicht zu halten ist', async () => {
  const { book, received, runtime } = await setup({ ...mask, limits: { costUSD: 1 } })
  expect(received).not.toHaveBeenCalled()
  expect(book.snapshot().records).toEqual([])
  expect(await runtime.overview(ROOT)).toMatchObject([{ work: [{ fault: 'cost-limit' }] }])
})

it('lässt die direkte Antwort ohne Modell und ohne Sessionlauf zu', async () => {
  const { book, received, replies } = await setup(mask, false)
  expect(received).not.toHaveBeenCalled()
  expect(book.snapshot().records).toEqual([])
  expect(replies).toMatchObject([{ message: message.id, agentId: 'assistant' }])
})

it('führt nach dem Nutzerstopp nur den vorgemerkten Gedanken durch dieselben Regeln', async () => {
  const next = { ...message, id: 'm2', text: 'Nachfrage Vertraulich' }
  const { runtime, book, received } = await setup(mask, true, [message, next])
  const work = async () => (await runtime.overview(ROOT))[0]?.work
  await vi.waitFor(async () =>
    expect(await work()).toMatchObject([
      { message: message.id, state: 'running' },
      { message: next.id, state: 'queued' }
    ])
  )
  expect(received).toHaveBeenCalledOnce()
  const stop = (id: string) => runtime.stop(ROOT, { agent: 'assistant', chat: message.chat, message: id })
  expect(stop(message.id)).toBe(true)
  expect(received.mock.calls[0]![1].aborted).toBe(true)
  await vi.waitFor(() => expect(received).toHaveBeenCalledTimes(2))
  const [prompt, signal] = received.mock.calls[1]!
  expect(prompt).toContain('Nachfrage')
  expect(prompt).not.toContain('Vertraulich')
  expect(signal.aborted).toBe(false)
  expect(stop(message.id)).toBe(false)
  expect(stop(next.id)).toBe(true)
  await vi.waitFor(() => {
    const rows = book.snapshot().records
    expect(rows).toHaveLength(2)
    for (const row of rows)
      expect(book.evaluations(row)).toMatchObject([{ result: 'interrupted', interventions: ['redacted'] }])
  })
})
