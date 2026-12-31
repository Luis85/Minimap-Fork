/** Die Verweisgrenze gilt auch für den Grundkontext, den der Hauptprozess beim Senden ergänzt. */
import { expect, it, onTestFinished, vi } from 'vitest'
import type { InferInput } from 'valibot'
import { routeNative } from '@src/main/ipc/routes/native'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import { createWorkContexts, type WorkContexts } from '@src/main/work-contexts'
import { native } from '@src/shared/contract/native'
import type { savedDraft } from '@src/shared/sessions/native-draft'
import type { NativeStart } from '@src/shared/sessions/native-provider'
import { BASE_ATTACHMENT, baseContext, baseDigest } from '@src/shared/work-contexts/base-context'
import { memoryFiles } from '@tests/fakes/memory-files'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { nativeAppData } from '@tests/fakes/native-app-data'
import { fakeNativeFolders } from '@tests/fakes/native-folders'
import { memoryHistory, savedChats } from '@tests/fakes/native-history'
import { testNativeSessions } from '@tests/fakes/native-registry'
import { memoryWorkContextStore } from '@tests/fakes/work-context-store'
import { routeHarness } from '@tests/support/route-harness'
import { env, files, goal, user, valueOf } from '../../work-contexts/mcp-seed'
import { page } from './native-harness'

type Draft = InferInput<typeof savedDraft>
const greeting = 'Begrüße mich'
const options = { model: 'm', profile: 'read-only' as const, effort: null }
const names = Array.from({ length: 49 }, (_, i) => `notiz-${i}.md`)
const base = { kind: 'attachment', name: BASE_ATTACHMENT }
const targetGoal = { ...goal, text: 'Vergleiche die Fristen in den Notizen.' }

async function app(data: ReturnType<typeof nativeAppData>, contexts: WorkContexts, starts: NativeStart[]) {
  const provider = fakeNativeProvider('complete', 'codex', ({ prompt }, finish) =>
    finish(prompt === greeting ? 'Hallo' : 'Geprüft')
  )
  const forward = provider.start.bind(provider)
  vi.spyOn(provider, 'start').mockImplementation((input) => {
    starts.push(structuredClone(input))
    return forward(input)
  })
  const capabilities = valueOf(await provider.capabilities())
  vi.spyOn(provider, 'capabilities').mockResolvedValue({
    value: {
      ...capabilities,
      features: { ...capabilities.features, references: 'confirmed', attachments: 'confirmed' }
    }
  })
  const history = memoryHistory(data)
  const workspace = memoryFiles(Object.fromEntries(names.map((name) => [name, 'Text ' + name])))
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
  return { call, window: page(1), history, sessions }
}

function createContext(contexts: WorkContexts, title: string, entries: (typeof goal)[]) {
  return contexts.as(user).create(env, {
    operationId: crypto.randomUUID(),
    title,
    entries,
    provenance: { origin: 'user' },
    template: 'feature'
  })
}

type App = Awaited<ReturnType<typeof app>>

async function greet({ call, window }: App, contexts: WorkContexts, count: 48 | 49) {
  const { snapshot } = valueOf(await call(native.open, 'codex', window))
  const { sessionId } = snapshot
  const origin = valueOf(await createContext(contexts, 'Anfang', []))
  expect(await contexts.attachSession(env, origin.id, snapshot, undefined, true)).toEqual({ value: true })
  const first = { sessionId, commandId: 'frage', prompt: greeting, options, references: [] }
  const { history } = valueOf(await call(native.start, first, window))
  const answer = history[0]?.events.find((event) => event.kind === 'text-delta')
  if (answer?.kind !== 'text-delta') throw Error('Antwort zum Zitieren fehlt')
  expect(answer.text).toBe('Hallo')
  const references = names.slice(0, count).map((entry) => ({ kind: 'file' as const, entry }))
  const draft = { revision: 'r1', text: 'Prüfe die Notizen', quote: answer.text, references, options, items: [] }
  return { snapshot, origin, draft }
}

async function switchTarget(contexts: WorkContexts, { snapshot, origin }: Awaited<ReturnType<typeof greet>>) {
  const { sessionId } = snapshot
  const { id, revision, entries } = valueOf(await createContext(contexts, 'Notizen', [targetGoal]))
  const structure = valueOf(await contexts.structure(env, id))
  const rights = valueOf(await contexts.access(env, id))
  const attached = { revision, digest: baseDigest(baseContext(entries, structure, rights.sections)) }
  expect(await contexts.attachSession(env, id, snapshot, attached, false)).toEqual({ value: true })
  const grants = async () => valueOf(await contexts.access(env, id)).grants
  const initialGrants = await grants()
  expect(initialGrants).toEqual([])
  const links = () => contexts.sessionLinks(env)
  const selection = await links()
  expect(selection).toMatchObject({
    value: {
      links: [
        { session: sessionId, contextId: origin.id, role: 'none', origin: true },
        { session: sessionId, contextId: id, role: 'target', attached }
      ],
      uses: []
    }
  })
  return { workContext: { id, ...attached }, selection, links, initialGrants, grants }
}

async function setup(count: 48 | 49) {
  const store = memoryWorkContextStore()
  const contexts = createWorkContexts(store, files)
  onTestFinished(() => contexts.dispose())
  const data = nativeAppData()
  // Auch ein unbeabsichtigter Start beim Wiederöffnen zählt.
  const starts: NativeStart[] = []
  let current = await app(data, contexts, starts)
  onTestFinished(() => current.sessions.dispose())
  const chat = await greet(current, contexts, count)
  const {
    draft,
    snapshot: { sessionId }
  } = chat
  const { workContext, ...target } = await switchTarget(contexts, chat)

  async function save(next: Draft, previous: string | null) {
    const input = { sessionId, previous, draft: next }
    expect(await current.call(native.saveDraft, input, current.window)).toEqual({ value: true })
  }
  await save(draft, null)
  function request(input: Draft, commandId: string) {
    return {
      sessionId,
      commandId,
      options,
      prompt: input.text,
      workContext,
      references: [...input.references, { kind: 'quote' as const, text: input.quote }]
    }
  }
  const send = (input: ReturnType<typeof request>) => current.call(native.start, input, current.window)
  const read = () => current.call(native.snapshot, sessionId, current.window)
  async function reopen() {
    current.sessions.dispose()
    current = await app(data, contexts, starts)
    const result = await read()
    expect.soft(current.history.fateOf(sessionId)).toBeUndefined()
    expect.soft(current.history.notices()).toEqual([])
    return result
  }
  return {
    data,
    draft,
    starts,
    ...target,
    save,
    request,
    send,
    read,
    reopen,
    uses: (commandId: string) => store.commandUses(sessionId, commandId)
  }
}

type Chat = Awaited<ReturnType<typeof setup>>
type Request = ReturnType<Chat['request']>

function events(text: string) {
  return [{ kind: 'started' }, { kind: 'text-delta', text }, { kind: 'completed' }]
}

const firstTurn = { commandId: 'frage', prompt: greeting, events: events('Hallo') }

async function expectUnsent(chat: Chat, commandId: string) {
  expect.soft(chat.starts.map((input) => input.prompt)).toEqual([greeting])
  expect.soft(await chat.uses(commandId)).toEqual({ value: [] })
  expect.soft(await chat.links()).toStrictEqual(chat.selection)
  expect.soft(await chat.grants()).toStrictEqual(chat.initialGrants)
  expect.soft(savedChats(chat.data)).not.toContain(BASE_ATTACHMENT)
  expect.soft(await chat.read()).toMatchObject({ value: { draft: chat.draft, history: [firstTurn] } })
}

async function expectRejected(chat: Chat, commandId: string) {
  const input = chat.request(chat.draft, commandId)
  expect(input.references).toHaveLength(50)
  // Bei einem Vertragsfehler trotzdem prüfen, ob der Anbieter den Auftrag schon bekam.
  const reply = await chat.send(input).catch((error: unknown) => error)
  expect.soft(reply).toStrictEqual({ reason: 'invalid', referenceCount: 51 })
  await expectUnsent(chat, commandId)
}

async function expectSentOnce(chat: Chat, input: Request) {
  const { commandId, prompt, references, workContext, sessionId } = structuredClone(input)
  const all = [...references, base]
  expect(all).toHaveLength(50)
  const history = [firstTurn, { commandId, prompt, references: all, events: events('Geprüft') }]
  const accepted = structuredClone(await chat.send(input))
  expect(accepted).toMatchObject({ value: { history } })
  expect(chat.starts).toHaveLength(2)
  const sent = chat.starts[1]
  expect(sent).toMatchObject({ sessionId, prompt })
  expect(sent?.references).toEqual(all)
  expect(sent?.contents).toEqual([
    ...references.flatMap((ref, index) => (ref.kind === 'file' ? [{ index, text: 'Text ' + ref.entry }] : [])),
    { index: 49, text: expect.stringContaining(`\n${targetGoal.text}\n`) }
  ])
  const use = {
    session: sessionId,
    contextId: workContext.id,
    revision: workContext.revision,
    commandId,
    outcome: 'sent'
  }
  const links = structuredClone(await chat.links())
  expect(links).toMatchObject({ value: { uses: [use] } })
  const target = valueOf(links).links.find(
    (link) => link.session === sessionId && link.contextId === workContext.id && link.role === 'target'
  )
  expect(target).toBeDefined()
  expect(target).not.toHaveProperty('attached')

  expect(await chat.send(input)).toEqual(accepted)
  expect(chat.starts).toHaveLength(2)
  expect(await chat.links()).toStrictEqual(links)
  expect(await chat.reopen()).toMatchObject({ value: { history } })
  expect(await chat.links()).toStrictEqual(links)
  expect(chat.starts).toHaveLength(2)
}

it('sendet alle 50 Verweise einmal und liest beide Runden', async () => {
  const chat = await setup(48)
  await expectSentOnce(chat, chat.request(chat.draft, 'notizen'))
})

it('sendet nach Abwahl einer Datei genau einmal', async () => {
  const chat = await setup(49)
  await expectRejected(chat, 'notizen')
  const restored = valueOf(await chat.reopen())
  await expectUnsent(chat, 'notizen')
  if (!restored.draft) throw Error('Gesicherter Entwurf fehlt')
  const { draft } = restored
  const reduced = { ...draft, revision: 'r2', references: draft.references.slice(1) }
  await chat.save(reduced, draft.revision)
  expect(await chat.read()).toMatchObject({ value: { draft: reduced, history: [firstTurn] } })
  expect(chat.starts).toHaveLength(1)
  await expectSentOnce(chat, chat.request(reduced, 'auswahl-geändert'))
})

it('weist 51 Verweise auch mit neuer Kennung ab', async () => {
  const chat = await setup(49)
  await expectRejected(chat, 'notizen')
  await expectRejected(chat, 'notizen')
  await expectRejected(chat, 'neuer-versuch')
  await chat.reopen()
  await expectUnsent(chat, 'neuer-versuch')
})
