import { expect, it, vi } from 'vitest'
import { parse } from 'valibot'
import { storedFile } from '@src/main/adapters/app-data/call-files'
import { APP_FILES } from '@src/main/ports/app-data'
import type { AgentTurns } from '@src/main/ports/agent-provider'
import { harnessTurn } from '@src/main/ports/harness-turn'
import { createProviderPolicy } from '@src/main/providers'
import { commitTurns, createSessionRegister, isolatedAssistants, prepareSingle, singleRun } from '@src/main/sessions'
import type { HarnessRules } from '@src/main/sessions/harness-interceptors'
import { turnInputSchema, type TurnEvent } from '@src/shared/agent-provider'
import { absolutePath } from '@src/shared/brands'
import { instanceId } from '@src/shared/sessions/provider-target'
import { memoryAppData } from '@tests/fakes/app-data'

const root = absolutePath('/projekt')
const cwd = absolutePath('/extern')
const signal = new AbortController().signal
const input = parse(turnInputSchema, {
  cwd,
  threadId: 'thread',
  agentId: 'agent',
  deliveryId: 'delivery',
  runId: 'run',
  session: { kind: 'new', id: '0b2bcfa8-161a-4896-ae95-df56a14b722f' },
  prompt: 'projektwort lokalwort',
  capabilityProfile: 'read-only',
  deadline: Number.MAX_SAFE_INTEGER
})

function setup(rules: HarnessRules, local = rules) {
  const { appData } = memoryAppData()
  const file = storedFile(appData, APP_FILES.sessionRegister)
  const book = createSessionRegister(file, { error: vi.fn() }, Date.now, undefined, (path) =>
    path === root ? rules : local
  )
  const policy = createProviderPolicy(
    () => new Map(),
    'posix',
    'claude',
    undefined,
    undefined,
    undefined,
    undefined,
    (source, provider, work, environment) => singleRun(book, source, provider, work, undefined, environment),
    prepareSingle(book.rules)
  )
  const run = async (provider: string, startTurn: AgentTurns['startTurn']) => {
    const events: TurnEvent[] = []
    const turns = policy.turns({ startTurn }, provider, 'inbox', root)
    for await (const event of harnessTurn(turns, input, signal)) events.push(event)
    return events
  }
  const journal = () => book.snapshot().records.flatMap((row) => book.evaluations(row))
  return { book, run, journal }
}

it.each([
  ['claude', { limits: { steps: 1 }, patterns: [] }, 'step-limit'],
  ['gemini', { limits: { timeMs: 0 }, patterns: [] }, 'time-limit'],
  ['codex', { limits: { costUSD: 1 }, patterns: [] }, 'cost-limit'],
  ['ollama', { limits: { costUSD: 1 }, patterns: [] }, 'cost-limit'],
  ['claude:arbeit', { limits: {}, patterns: undefined }, 'redaction-unavailable']
] as const)('lehnt %s vor Übergabe und Registereintrag ab', async (provider, rules, reason) => {
  const { book, run } = setup(rules)
  const start = vi.fn<AgentTurns['startTurn']>()
  expect(await run(provider, start)).toEqual([{ kind: 'failure', reason }])
  expect(start).not.toHaveBeenCalled()
  expect(book.snapshot().records).toEqual([])
})

it('beachtet beide Ordner, gibt dem lokalen Adapter die engere Grenze und lässt die Antwort unverändert', async () => {
  const { run, journal } = setup(
    { limits: { steps: 5, timeMs: 90000 }, patterns: ['projektwort'] },
    { limits: { steps: 2, timeMs: 60000 }, patterns: ['lokalwort'] }
  )
  const answer = { kind: 'result', decision: { kind: 'reply', body: input.prompt } } as const
  const emitted = await run('ollama', async function* (request, _signal, harness) {
    expect(request.prompt).toBe('███████████ █████████')
    expect(request.deadline).toBeLessThanOrEqual(Date.now() + 60000)
    expect(harness?.steps).toBe(2)
    expect(harness?.redact?.('Werkzeug: projektwort')).toBe('Werkzeug: ███████████')
    yield answer
  })
  expect(emitted).toEqual([answer])
  expect(journal()).toMatchObject([{ result: 'completed', interventions: ['redacted'] }])
  expect(JSON.stringify(journal())).not.toContain('projektwort')
})

it('begrenzt auch die Vorbereitung und unterscheidet den Ablauf vom Nutzerabbruch', async () => {
  const { run, journal } = setup({ limits: { timeMs: 20 }, patterns: [] })
  const events = await run('codex', async function* (_request, stopped) {
    await new Promise<void>((resolve) => stopped.addEventListener('abort', () => resolve(), { once: true }))
    yield { kind: 'failure', reason: 'canceled' }
  })
  expect(events).toEqual([{ kind: 'failure', reason: 'time-limit' }])
  expect(journal()).toMatchObject([{ result: 'failed', limits: ['time'] }])
})

const isolated = { sessionId: input.session.id, allowed: () => true, model: 'sonnet', prompt: input.prompt, signal }
const accounts = { of: () => parse(instanceId, 'claude'), stopIn: () => undefined }
it('Studio und Commit übergeben bei nicht einhaltbarer Kostengrenze nichts', async () => {
  const { book } = setup({ limits: { costUSD: 1 }, patterns: [] })
  const start = vi.fn()
  const review = vi.fn()
  const studio = isolatedAssistants(book, () => ({ review }))('claude')
  const commit = commitTurns(book, { pipes: true, start }, accounts, () => true)(root)
  if (typeof commit !== 'function') throw new Error('Commit-Turn fehlt')
  expect(await commit(cwd, input.prompt, signal)).toEqual({ ok: false, reason: 'cost-limit' })
  expect(await studio?.run(root, isolated, (body) => ({ body }))).toEqual({ reason: 'cost-limit' })
  expect(start).not.toHaveBeenCalled()
  expect(review).not.toHaveBeenCalled()
})

it('übergibt nur die geschwärzte Kopie an das isolierte Review im Studio', async () => {
  const { book, journal } = setup({ limits: {}, patterns: ['projektwort'] })
  const review = vi.fn(async () => ({ value: input.prompt }))
  const studio = isolatedAssistants(book, () => ({ review }))('claude')
  expect(await studio?.run(root, isolated, (body) => ({ body }))).toEqual({ body: input.prompt })
  expect(review).toHaveBeenCalledWith(expect.objectContaining({ prompt: '███████████ lokalwort' }))
  expect(journal()).toMatchObject([{ result: 'completed', interventions: ['redacted'] }])
})

it('nennt die erreichte Schrittgrenze im Ergebnis und im Journal', async () => {
  const { run, journal } = setup({ limits: { steps: 1 }, patterns: [] })
  const events = await run('ollama', async function* () {
    yield { kind: 'failure', reason: 'failed', reached: 'steps' }
  })
  expect(events).toEqual([{ kind: 'failure', reason: 'step-limit', reached: 'steps' }])
  expect(journal()).toMatchObject([{ result: 'failed', limits: ['steps'] }])
})
