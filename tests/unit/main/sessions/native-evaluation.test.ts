import { recordingEvents } from '@tests/fakes/event-sink'
import { storedFile } from '@src/main/adapters/app-data/call-files'
import { APP_FILES } from '@src/main/ports/app-data'
import { memoryAppData } from '@tests/fakes/app-data'
import { createSessionRegister } from '@src/main/sessions/session-register'
import { createSessionEvents } from '@src/main/sessions/session-events'
import { singleRun } from '@src/main/sessions/single-run'
import { parse } from 'valibot'
import { afterEach, expect, it, vi } from 'vitest'
import type { NativeEntry } from '@src/main/ports/native-history'
import { nativeEvaluation } from '@src/main/sessions/native-evaluation'
import { nativeEvents } from '@src/main/sessions/native-events'
import { absolutePath } from '@src/shared/brands'
import { conversation } from '@src/shared/contract/native'
import { applyNativeEvent, nativeEvent } from '@src/shared/sessions/native-session'

const root = absolutePath('/projekt')
const sessionId = '9c55875b-b1b4-40d2-8559-7b877c19cfc3'
const runId = 'd783dd5f-3c64-4a14-8214-d7c2d860a581'
const config = { cwd: root, model: 'test', effort: null, profile: 'approval' }
const secret = 'Bearer vertraulich'
const ids = { requestId: 'frage', actionId: 'aktion' }

afterEach(() => vi.restoreAllMocks())

function setup(providerId: string, sessions?: ReturnType<typeof createSessionEvents>) {
  const now = vi.spyOn(Date, 'now').mockReturnValue(120)
  const entry: NativeEntry = {
    kind: 'native',
    environment: root,
    cwd: root,
    conversation: parse(conversation, {
      snapshot: {
        sessionId,
        providerId,
        phase: 'free',
        accountId: 'konto',
        threadId: 'thread',
        sequence: 0,
        lastRun: null
      },
      history: [{ commandId: 'auftrag', prompt: secret, submittedAt: 100, events: [] }]
    })
  }
  const events = nativeEvents(entry, sessions)
  function record(kind: string, extra = {}) {
    const { snapshot } = entry.conversation
    const event = parse(nativeEvent, {
      sessionId,
      sequence: snapshot.sequence + 1,
      kind,
      ...(kind !== 'connection-lost' && kind !== 'closed' && { runId }),
      ...extra
    })
    const next = applyNativeEvent(snapshot, event)
    if ('reason' in next) throw new Error(next.reason)
    entry.conversation.snapshot = next
    events.record(event)
    events.publish(event)
    return nativeEvaluation(entry, event)
  }
  return { entry, record, now }
}

it('wertet bei Claude nur die letzte Messung und die Arten der Eingriffe aus, ohne Werkzeugausgabe', () => {
  const { record } = setup('claude')
  expect(record('started', { config })).toBeUndefined()
  record('usage', { inputTokens: 7, outputTokens: 5, costUSD: 1 })
  record('steered', { text: secret })
  record('requested', { request: { ...ids, kind: 'question', subject: secret } })
  record('resolved', { ...ids, decision: 'reply' })
  record('tool', {
    tool: {
      actionId: 'werkzeug',
      action: 'command',
      status: 'completed',
      provenance: 'provider',
      output: { text: secret, truncated: false }
    }
  })
  record('text-delta', { text: secret })
  record('steered', { text: secret })
  expect(record('usage', { inputTokens: 8, outputTokens: 0, costUSD: 0 })).toBeUndefined()
  const summary = record('completed')
  expect(summary).toEqual({
    runId,
    result: 'completed',
    durationMs: 20,
    inputTokens: 8,
    outputTokens: 0,
    costUSD: 0,
    interventions: ['steered', 'resolved', 'steered'],
    limits: []
  })
  expect(JSON.stringify(summary)).not.toContain(secret)
  expect(record('closed')).toBeUndefined()
})

it('unterscheidet bei Codex eine gemessene Null von unbekannten Kosten', () => {
  const { record, now } = setup('codex')
  record('started', { config })
  record('usage', { inputTokens: 0, outputTokens: 9 })
  now.mockReturnValue(100)
  expect(record('interrupted')).toEqual({
    runId,
    result: 'interrupted',
    durationMs: 0,
    inputTokens: 0,
    outputTokens: 9,
    costUSD: null,
    interventions: [],
    limits: []
  })
  expect(record('connection-lost')).toBeUndefined()
})

it.each([
  ['ollama', 'step-limit', ['steps']],
  ['claude', 'timeout', ['time']],
  ['codex', 'rate-limited', []]
] as const)('nennt für %s nur die durch %s belegte Laufgrenze', (provider, reason, limits) => {
  const { record, now } = setup(provider)
  record('started', { config })
  now.mockReturnValue(99)
  expect(record('failed', { reason, reusable: true })).toEqual({
    runId,
    result: 'failed',
    durationMs: null,
    inputTokens: null,
    outputTokens: null,
    costUSD: null,
    interventions: [],
    limits
  })
})

it.each(['connection-lost', 'closed'])('behält beim Verlust durch %s nur die bekannten Werte', (kind) => {
  const { record } = setup('claude')
  record('started', { config })
  record('usage', { inputTokens: 1, outputTokens: 2, costUSD: 0.02 })
  expect(record(kind)).toEqual({
    runId,
    result: 'unknown',
    durationMs: null,
    inputTokens: 1,
    outputTokens: 2,
    costUSD: 0.02,
    interventions: [],
    limits: []
  })
})

it('übernimmt keine Messungen aus dem vorherigen Lauf oder einen fehlenden Startzeitpunkt', () => {
  const { entry, record } = setup('ollama')
  record('started', { config })
  record('usage', { inputTokens: 23, outputTokens: 15 })
  record('completed')
  entry.conversation.history.push({ commandId: 'neu', prompt: secret, events: [] })
  record('started', { config, runId: 'neu' })
  expect(record('completed', { runId: 'neu' })).toMatchObject({
    runId: 'neu',
    durationMs: null,
    inputTokens: null,
    outputTokens: null
  })
})

it('meldet den Verlust nach erneutem Öffnen beim Schließen nicht ein zweites Mal', () => {
  const { entry, record } = setup('codex')
  record('started', { config })
  expect(record('connection-lost')?.result).toBe('unknown')
  entry.conversation.snapshot = { ...entry.conversation.snapshot, phase: 'free' }
  expect(record('closed')).toBeUndefined()
})

it('bewahrt native und einzelne Läufe nach dem Neustart im Profil, ohne Texte aus dem Gespräch', () => {
  const file = storedFile(memoryAppData().appData, APP_FILES.sessionRegister)
  let clock = 50
  const open = () => createSessionRegister(file, { error: vi.fn() }, () => clock)
  const book = open()
  const sessions = createSessionEvents({ sessionRegister: book, environments: () => [], sink: undefined })
  const { record } = setup('claude', sessions)
  record('started', { config })
  record('steered', { text: secret })
  record('usage', { inputTokens: 7, outputTokens: 0, costUSD: 0 })
  const native = record('completed')
  const finish = singleRun(book, 'assistant', 'claude', root)
  const id = book.snapshot().records.at(-1)!.id
  clock += 31
  finish('failed', { inputTokens: 12, outputTokens: 0 })
  book.dispose()
  const next = open()
  const commit = singleRun(next, 'commit', 'claude', root)
  const last = next.snapshot().records.at(-1)!.id
  commit('exited')
  next.dispose()
  const read = file.read()
  expect(read.ok && read.value?.['runJournal']).toEqual({
    [root]: {
      [runId]: { ...native, sessionId },
      [id]: {
        runId: id,
        result: 'failed',
        durationMs: 31,
        inputTokens: 12,
        outputTokens: 0,
        costUSD: null,
        interventions: [],
        limits: []
      },
      [last]: {
        runId: last,
        result: 'completed',
        durationMs: 0,
        inputTokens: null,
        outputTokens: null,
        costUSD: null,
        interventions: [],
        limits: []
      }
    }
  })
  expect(JSON.stringify(read)).not.toContain(secret)
})

it('speichert auch ohne Statusänderung, verwirft freie Kennungen und vergisst das Journal mit dem Verlauf', async () => {
  const file = storedFile(memoryAppData().appData, APP_FILES.sessionRegister)
  const book = createSessionRegister(file, { error: vi.fn() })
  const { id } = book.start({
    place: { environment: root, cwd: root },
    kind: 'native',
    provider: 'codex',
    holder: 'core'
  })
  book.shutdown()
  const item = {
    runId,
    result: 'unknown' as const,
    durationMs: null,
    inputTokens: null,
    outputTokens: null,
    costUSD: null,
    interventions: [],
    limits: []
  }
  book.evaluate(id, item)
  book.evaluate(id, { ...item, runId: secret })
  await Promise.resolve()
  const read = file.read()
  expect(read.ok && read.value?.['runJournal']).toEqual({ [root]: { [runId]: { ...item, sessionId: id } } })
  const row = book.get(id)!
  expect(book.evaluations(row)).toStrictEqual([item])
  // Vor E368 stand je Session eine Liste im Profil.
  vi.spyOn(file, 'read').mockReturnValueOnce({
    ok: true,
    value: { format: 1, runJournal: { [root]: { [id]: [item] } } }
  })
  expect(book.evaluations(row)).toStrictEqual([item])
  const second = { ...item, runId: '4c552416-b67f-4f66-9964-1e287be19536', result: 'completed' as const }
  book.evaluate(id, second)
  book.shutdown()
  const updated = file.read()
  expect(updated.ok && updated.value?.['runJournal']).toEqual({
    [root]: { [runId]: { ...item, sessionId: id }, [second.runId]: { ...second, sessionId: id } }
  })
  expect(book.evaluations(row)).toStrictEqual([item, second])
  book.forgetRuns(id)
  book.shutdown()
  const after = file.read()
  expect(after.ok && after.value?.['runJournal']).toEqual({})
})

it('trägt den Abbruch eines Einzelturns erst nach dem nachgewiesenen Prozessende ein', () => {
  const file = storedFile(memoryAppData().appData, APP_FILES.sessionRegister)
  const events = recordingEvents()
  const open = (dead: boolean) =>
    createSessionRegister(
      { ...file, turnProcess: { pid: dead ? 22 : 21, startedAt: 100, exited: () => dead } },
      { error: vi.fn() },
      Date.now,
      events
    )
  const owner = open(false)
  singleRun(owner, 'autopilot', 'claude', root)
  const id = owner.snapshot().records[0]!.id
  owner.shutdown()
  open(false).shutdown()
  const before = file.read()
  expect(before.ok && before.value?.['runJournal']).toEqual({})
  expect(events.events).toHaveLength(0)
  const another = open(true)
  open(true).shutdown()
  another.shutdown()
  open(true).shutdown()
  expect(events.events).toHaveLength(1)
  expect(events.events[0]).toMatchObject({
    name: 'session.run-evaluated',
    payload: { runId: id, result: 'unknown' }
  })
  expect(events.events[0]?.payload).not.toHaveProperty('sessionId')
  const after = file.read()
  expect(after.ok && after.value?.['runJournal']).toEqual({
    [root]: {
      [id]: {
        runId: id,
        result: 'unknown',
        durationMs: null,
        inputTokens: null,
        outputTokens: null,
        costUSD: null,
        interventions: [],
        limits: []
      }
    }
  })
})
