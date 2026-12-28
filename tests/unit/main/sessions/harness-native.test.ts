import { expect, it, vi } from 'vitest'
import { nativeGuard } from '@src/main/sessions/harness-native'
import { absolutePath, entryPath } from '@src/shared/brands'
import { testNativeSessions } from '@tests/fakes/native-registry'
import { fakeNativeFolders } from '@tests/fakes/native-folders'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { nativeAppData } from '@tests/fakes/native-app-data'
import { jsonNativeHistory } from '@src/main/adapters/app-data/native-history'
import { storedFile } from '@src/main/adapters/app-data/call-files'
import { APP_FILES } from '@src/main/ports/app-data'
import { memoryAppData } from '@tests/fakes/app-data'
import { createSessionEvents } from '@src/main/sessions/session-events'
import { createSessionRegister } from '@src/main/sessions/session-register'
import type { HarnessRules } from '@src/main/sessions/harness-interceptors'

const root = absolutePath('/projekt')
const options = { profile: 'read-only' as const, effort: null, model: 'm' }

async function setup(
  rules: HarnessRules | ((folder: typeof root) => HarnessRules),
  name = 'claude',
  mode: 'wait' | 'complete' = 'complete',
  cwd = root
) {
  const history = jsonNativeHistory(nativeAppData())
  const provider = fakeNativeProvider(mode, name)
  const start = vi.spyOn(provider, 'start')
  const sessionRegister = createSessionRegister(
    storedFile(memoryAppData().appData, APP_FILES.sessionRegister),
    { error: vi.fn() },
    Date.now,
    undefined,
    typeof rules === 'function' ? rules : () => rules
  )
  const folders = fakeNativeFolders()
  folders.claim = async () => ({ value: { path: cwd, key: 'root', dispose: () => undefined } })
  const sessions = testNativeSessions(history, provider, folders, undefined, undefined, undefined, [], {
    sessionRegister,
    sessions: createSessionEvents({ sessionRegister, environments: () => [], sink: undefined })
  })
  const opened = await sessions.open(root)
  if ('reason' in opened) throw Error(opened.reason)
  const { sessionId } = opened.value.snapshot
  const found = sessions.find(root, sessionId)
  if ('reason' in found) throw Error(found.reason)
  const run = () =>
    found.value.start({ commandId: 'one', sessionId, prompt: 'Bitte privat prüfen', references: [], options })
  return { run, start, history, sessionRegister, item: found.value, provider, sessionId }
}

it.each(['claude', 'codex', 'ollama'])('weist nicht bindende Kosten vor der Übergabe an %s zurück', async (name) => {
  const { run, start } = await setup({ patterns: [], limits: { costUSD: 1 } }, name)
  expect(await run()).toEqual({ reason: 'cost-limit' })
  expect(start).not.toHaveBeenCalled()
})

it('übergibt nichts bei fehlenden Schwärzmustern oder nicht zählbaren Werkzeugaufrufen', async () => {
  for (const [patterns, reason] of [
    [undefined, 'redaction-unavailable'],
    [[], 'step-limit']
  ] as const) {
    const { run, start } = await setup({ patterns, limits: { steps: 2 } })
    expect(await run()).toEqual({ reason })
    expect(start).not.toHaveBeenCalled()
  }
})

it('schwärzt beim Senden und in der Ablage und lässt das Modellwort im Fenster stehen', async () => {
  const { run, start, history, item } = await setup({ patterns: ['privat', 'Hallo'], limits: {} })
  expect(await run()).toHaveProperty('value')
  expect(start.mock.calls[0]?.[0].prompt).not.toContain('privat')
  expect(start.mock.calls[0]?.[0]).not.toHaveProperty('harness')
  expect(JSON.stringify(item.entry.conversation.history)).toContain('Hallo')
  const saved = history.load()
  expect(saved).toHaveProperty('value')
  expect(JSON.stringify(saved)).not.toMatch(/privat|Hallo/)
})

it('beendet bei einer kürzeren Zeitgrenze mit dem Grund der Grenze', async () => {
  vi.useFakeTimers()
  try {
    const { run, item, provider } = await setup({ patterns: [], limits: { timeMs: 42 } }, 'codex', 'wait')
    const interrupt = vi.spyOn(provider, 'interrupt')
    await run()
    await vi.advanceTimersByTimeAsync(41)
    expect(interrupt).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    expect(interrupt).toHaveBeenCalledOnce()
    expect(item.entry.conversation.history.at(-1)?.events.at(-1)).toMatchObject({
      kind: 'failed',
      reason: 'time-limit'
    })
  } finally {
    vi.useRealTimers()
  }
})

it('schwärzt einen Treffer aus zwei Stücken nur im gespeicherten Gespräch', async () => {
  const { run, provider, sessionId, item, history, sessionRegister } = await setup(
    { patterns: ['Hallo Welt'], limits: {} },
    'codex',
    'wait'
  )
  await run()
  const state = item.entry.conversation.snapshot
  if (state.phase !== 'active') throw Error('Kein Lauf')
  provider.report(sessionId, { kind: 'text-delta', text: ' Welt', runId: state.runId })
  provider.report(sessionId, { kind: 'completed', runId: state.runId })
  const events = item.entry.conversation.history.at(-1)?.events
  expect(
    events
      ?.filter((event) => event.kind === 'text-delta')
      .map((event) => event.text)
      .join('')
  ).toBe('Hallo Welt')
  const saved = history.load()
  expect(saved).toHaveProperty('value')
  expect(JSON.stringify(saved)).not.toMatch(/Hallo|Welt/)
  const row = sessionRegister.get(sessionId)!
  expect(sessionRegister.evaluations(row)?.at(-1)?.interventions).toEqual(['redacted'])
})

it('setzt die strengere Regel der Arbeitskopie auch vor einem nativen Start durch', async () => {
  const policies = vi.fn((folder: typeof root): HarnessRules => ({
    limits: folder === root ? {} : { costUSD: 1 },
    patterns: []
  }))
  const { run, start } = await setup(policies, 'claude', 'complete', absolutePath('/kopie'))
  expect(await run()).toEqual({ reason: 'cost-limit' })
  expect(start).not.toHaveBeenCalled()
})

it.each(['completed', 'failed'] as const)('verliert die Zeitgrenze bei verspätetem %s nicht', async (kind) => {
  vi.useFakeTimers()
  try {
    const { run, item, provider } = await setup({ patterns: [], limits: { timeMs: 42 } }, 'codex', 'wait')
    vi.spyOn(provider, 'interrupt').mockImplementation(async ({ sessionId, runId }) => {
      provider.report(sessionId, { kind, runId, ...(kind === 'failed' && { reason: 'busy', reusable: false }) })
      return { value: true }
    })
    await run()
    await vi.advanceTimersByTimeAsync(42)
    expect(item.entry.conversation.history.at(-1)?.events.at(-1)).toMatchObject({
      kind: 'failed',
      reason: 'time-limit',
      reusable: kind !== 'failed'
    })
  } finally {
    vi.useRealTimers()
  }
})

it('behält geprüfte Bilddaten bei und schwärzt nur den Textanhang', async () => {
  const { item, provider, run, start } = await setup({ patterns: [], limits: {} })
  await run()
  const guard = nativeGuard(item.entry, provider, () => ({ patterns: ['data'], limits: {} }))
  const image = 'data:image/png;base64,QQ=='
  const result = guard.prepare({
    ...start.mock.calls[0]![0],
    references: [{ kind: 'glance' }, { kind: 'attachment', name: 'note.txt' }],
    contents: [
      { index: 0, text: image },
      { index: 1, text: 'data' }
    ]
  })
  if ('reason' in result) throw Error(result.reason)
  expect(result.value.contents?.[0]?.text).toBe(image)
  expect(result.value.contents?.[1]?.text).not.toContain('data')
})

it('vermerkt eine erst beim Laden der Skill-Anweisungen nötige Schwärzung in der Auswertung', async () => {
  const { item, provider, sessionId, sessionRegister, start } = await setup(
    { patterns: ['Quelltext'], limits: {} },
    'claude',
    'wait'
  )
  const capabilities = await provider.capabilities()
  if ('reason' in capabilities) throw Error(capabilities.reason)
  capabilities.value.features.skills = 'confirmed'
  vi.spyOn(provider, 'capabilities').mockResolvedValue(capabilities)
  const reply = await item.start({
    commandId: 'one',
    sessionId,
    prompt: 'Bitte prüfen',
    references: [{ kind: 'skill', id: 'plan' }],
    options
  })
  expect(reply).toHaveProperty('value')
  const input = start.mock.calls[0]![0]
  expect(input.harness?.redact?.('Prüfe den Quelltext.')).toBe('Prüfe den █████████.')
  provider.report(sessionId, { kind: 'completed', runId: input.runId })
  expect(sessionRegister.evaluations(sessionRegister.get(sessionId)!)?.at(-1)?.interventions).toEqual(['redacted'])
})

it('übergibt keinen Verweis, dessen Name oder Pfad durch die Schwärzung auf ein anderes Ziel zeigen würde', async () => {
  const { item, provider, run, start } = await setup({ patterns: [], limits: {} })
  await run()
  const guard = nativeGuard(item.entry, provider, () => ({ patterns: ['privat'], limits: {} }))
  for (const reference of [
    { kind: 'attachment', name: 'privat.txt' },
    { kind: 'file', entry: entryPath('privat/test.ts') },
    { kind: 'skill', id: 'privat' }
  ] as const) {
    const result = guard.prepare({ ...start.mock.calls[0]![0], references: [reference] })
    expect(result).toEqual({ reason: 'invalid-input' })
  }
})

it('schützt nachgeladene Mail-Texte auch ohne Skills und zählt die Schwärzung für den laufenden Turn', async () => {
  const { item, run, start, provider, sessionId, sessionRegister } = await setup(
    { patterns: ['intern'], limits: {} },
    'codex',
    'wait'
  )
  item.entry.mailTools = true
  await run()
  const input = start.mock.calls[0]![0]
  expect(input.harness?.redact?.('QA intern')).toBe('QA ██████')
  provider.report(sessionId, { kind: 'completed', runId: input.runId })
  expect(sessionRegister.evaluations(sessionRegister.get(sessionId)!)?.at(-1)?.interventions).toEqual(['redacted'])
})
