/** Die Verweisgrenze gilt auch für den Grundkontext, den der Hauptprozess beim Senden ergänzt. */
import { expect, it, onTestFinished, vi } from 'vitest'
import { array, object, optional, parse, string, unknown } from 'valibot'
import { chatName, endName } from '@src/main/adapters/app-data/chat-text'
import { routeNative } from '@src/main/ipc/routes/native'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import { createWorkContexts, type WorkContexts } from '@src/main/work-contexts'
import { native } from '@src/shared/contract/native'
import { BASE_ATTACHMENT, baseContext, baseDigest } from '@src/shared/work-contexts/base-context'
import { memoryFiles } from '@tests/fakes/memory-files'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { nativeAppData } from '@tests/fakes/native-app-data'
import { fakeNativeFolders } from '@tests/fakes/native-folders'
import { memoryChatFiles, memoryHistory, savedChats } from '@tests/fakes/native-history'
import { testNativeSessions } from '@tests/fakes/native-registry'
import { memoryWorkContextStore } from '@tests/fakes/work-context-store'
import { routeHarness } from '@tests/support/route-harness'
import { env, files, goal, user, valueOf } from '../../work-contexts/mcp-seed'
import { page } from './native-harness'

const options = { model: 'm', profile: 'read-only' as const, effort: null }
const names = Array.from({ length: 49 }, (_, i) => `notiz-${i}.md`)
const base = { kind: 'attachment', name: BASE_ATTACHMENT }

async function app(data: ReturnType<typeof nativeAppData>, contexts: WorkContexts) {
  const provider = fakeNativeProvider('complete', 'codex')
  const capabilities = valueOf(await provider.capabilities())
  vi.spyOn(provider, 'capabilities').mockResolvedValue({
    value: {
      ...capabilities,
      features: { ...capabilities.features, references: 'confirmed', attachments: 'confirmed' }
    }
  })
  const history = memoryHistory(data)
  const workspace = memoryFiles(Object.fromEntries(names.map((name) => [name, 'Text'])))
  const sessions = testNativeSessions(history, provider, fakeNativeFolders(), workspace)
  const registry = { environmentOf: () => ({ name: 'Projekt', path: env }) }
  const scopes = createConnectionScopes(vi.fn())
  const { call } = routeHarness((router) =>
    routeNative(
      router,
      sessions,
      registry,
      scopes.scopeOf,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      contexts.gate,
      contexts.sourceGate
    )
  )
  return { call, window: page(1), provider, history, sessions }
}

async function setup(count: number) {
  const contexts = createWorkContexts(memoryWorkContextStore(), files)
  onTestFinished(() => contexts.dispose())
  const data = nativeAppData()
  const { call, window, provider, sessions } = await app(data, contexts)
  const { snapshot } = valueOf(await call(native.open, 'codex', window))
  const { sessionId } = snapshot
  const first = { sessionId, commandId: 'frage', prompt: 'Begrüße mich', options, references: [] }
  const { history } = valueOf(await call(native.start, first, window))
  const answer = history[0]?.events.find((event) => event.kind === 'text-delta')
  if (answer?.kind !== 'text-delta') throw Error('Antwort zum Zitieren fehlt')

  const { id, revision, entries } = valueOf(
    await contexts.as(user).create(env, {
      operationId: crypto.randomUUID(),
      title: 'Notizen',
      entries: [goal],
      provenance: { origin: 'user' },
      template: 'feature'
    })
  )
  const structure = valueOf(await contexts.structure(env, id))
  const rights = valueOf(await contexts.access(env, id))
  const attached = { revision, digest: baseDigest(baseContext(entries, structure, rights.sections)) }
  expect(await contexts.attachSession(env, id, snapshot, attached, false)).toEqual({ value: true })

  const references = names.slice(0, count).map((entry) => ({ kind: 'file' as const, entry }))
  const draft = { revision: 'r1', text: 'Prüfe die Notizen', quote: answer.text, references, options, items: [] }
  expect(await call(native.saveDraft, { sessionId, previous: null, draft }, window)).toEqual({ value: true })
  const request = {
    sessionId,
    commandId: 'notizen',
    options,
    prompt: draft.text,
    workContext: { id, ...attached },
    references: [...references, { kind: 'quote' as const, text: draft.quote }]
  }
  async function readAgain() {
    sessions.dispose()
    const next = await app(data, contexts)
    onTestFinished(() => next.sessions.dispose())
    const result = await next.call(native.snapshot, sessionId, next.window)
    return { next, result }
  }
  async function reopen() {
    const { next, result } = await readAgain()
    expect.soft(next.history.fateOf(sessionId)).toBeUndefined()
    expect.soft(next.history.notices()).toEqual([])
    return result
  }
  return {
    data,
    draft,
    attached,
    request,
    readAgain,
    reopen,
    start: vi.spyOn(provider, 'start'),
    send: () => call(native.start, request, window),
    links: () => contexts.sessionLinks(env)
  }
}

it('sendet 48 Dateien, das Antwortzitat und den Grundkontext und liest alle 50 Verweise wieder', async () => {
  const { send, start, request, links, reopen } = await setup(48)
  expect(await send()).toHaveProperty('value')
  expect(start).toHaveBeenCalledOnce()
  const references = [...request.references, base]
  expect(start.mock.calls[0]?.[0].references).toEqual(references)
  expect(await links()).toMatchObject({ value: { uses: [{ commandId: request.commandId, outcome: 'sent' }] } })
  expect(await reopen()).toMatchObject({
    value: { history: [{ commandId: 'frage' }, { commandId: request.commandId, references }] }
  })
})

it('weist den 51. Verweis vor dem Anbieter ab und erhält Grundkontext, Verlauf und Entwurf', async () => {
  const { send, start, data, draft, attached, links, reopen } = await setup(49)
  // Auch wenn die Ausgangsprüfung der Route wirft, den tatsächlich gesicherten Stand nachlesen.
  const reply = await send().catch((error: unknown) => error)
  expect.soft(reply).toEqual({ reason: 'invalid' })
  expect.soft(start.mock.calls.map(([input]) => input.references.length)).toEqual([])
  expect.soft(await links()).toMatchObject({ value: { uses: [], links: [{ attached }] } })
  expect.soft(savedChats(data).includes(BASE_ATTACHMENT)).toBe(false)
  expect.soft(await reopen()).toMatchObject({ value: { draft, history: [{ commandId: 'frage' }] } })
})

// Nur die äußere Form lesen. Die Chat-Prüfung würde die Runde mit 51 Verweisen beim Laden ausblenden.
const journalRow = object({
  turns: optional(array(object({ id: string(), own: optional(unknown()), events: optional(array(unknown())) })))
})

it.each([50, 51])(
  'liest die zweite Runde mit %i Verweisen vor und nach dem Wiederöffnen aus dem Journal',
  async (total) => {
    const { data, draft, links, readAgain, request, send, start } = await setup(total - 2)
    const reply = await send().catch((error: unknown) => error)
    const isVisible = total <= 50
    if (isVisible) expect(reply).toHaveProperty('value')
    expect(start).toHaveBeenCalledOnce()
    const input = start.mock.calls[0]?.[0]
    if (!input) throw Error('Der zweite Aufruf beim Testanbieter fehlt')
    const { commandId, prompt, sessionId } = request
    const references = [...request.references, base]
    expect(references).toHaveLength(total)
    expect(input.references).toEqual(references)
    expect(await links()).toMatchObject({ value: { uses: [{ commandId, outcome: 'sent' }] } })

    const run = { sessionId, runId: input.runId }
    const chatFiles = memoryChatFiles(data)
    const journal = endName(chatName(sessionId), 1)
    const fileNames = valueOf(chatFiles.names())
    function readFiles() {
      return new Map(
        fileNames.map((name) => {
          const text = valueOf(chatFiles.read(name))
          if (text === undefined) throw Error(`Die Chatdatei ${name} fehlt`)
          return [name, Buffer.from(text)] as const
        })
      )
    }
    function expectJournalTurn(text: string | undefined) {
      if (text === undefined) throw Error('Das Chatjournal fehlt')
      expect(text.endsWith('\n')).toBe(true)
      const [head, ...rows] = text
        .trimEnd()
        .split('\n')
        .map((line): unknown => JSON.parse(line))
      expect(head).toEqual({ format: 1, id: sessionId })
      const changes = rows.flatMap((row) => parse(journalRow, row).turns ?? []).filter(({ id }) => id === commandId)
      expect(changes.map(({ own }) => own)).toContainEqual(expect.objectContaining({ commandId, prompt, references }))
      const events = changes.flatMap((change) => change.events ?? [])
      expect(events).toMatchObject([
        { ...run, kind: 'started' },
        { ...run, kind: 'text-delta', text: 'Hallo' },
        { ...run, kind: 'completed' }
      ])
    }

    const before = readFiles()
    expectJournalTurn(before.get(journal)?.toString())
    const { next, result } = await readAgain()
    // Der Leser kann eine Abschrift anlegen. Die schon vorhandenen Dateien müssen bytegleich bleiben.
    const after = readFiles()
    expect(after).toEqual(before)
    expectJournalTurn(after.get(journal)?.toString())
    expect(next.history.fateOf(sessionId)).toBeUndefined()
    expect(next.history.notices()).toMatchObject(isVisible ? [] : [{ reason: 'incomplete', id: sessionId }])
    expect(result).toMatchObject({
      value: isVisible
        ? { history: [{ commandId: 'frage' }, { commandId, prompt, references }] }
        : { draft, history: [{ commandId: 'frage' }] }
    })
  }
)
