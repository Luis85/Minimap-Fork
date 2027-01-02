/** Native IPC-Route mit SQLite-Bestand und den Prüfungen für Grundkontext, Übergabe und Wissensquellen. */
import { expect, onTestFinished, vi } from 'vitest'
import { routeNative } from '@src/main/ipc/routes/native'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import type { WindowConnection as Page } from '@src/main/ports/connection'
import type { WorkContextStore } from '@src/main/ports/work-context-store'
import { createWorkContexts } from '@src/main/work-contexts'
import { recipientOf, type ContextGate } from '@src/main/work-contexts/sessions'
import { absolutePath } from '@src/shared/brands'
import { native } from '@src/shared/contract/native'
import { baseContext, baseDigest } from '@src/shared/work-contexts/base-context'
import { selected, sourceDigest } from '@src/shared/work-contexts/sources'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { nativeAppData } from '@tests/fakes/native-app-data'
import { fakeNativeFolders } from '@tests/fakes/native-folders'
import { memoryHistory } from '@tests/fakes/native-history'
import { testNativeSessions as createNativeSessions } from '@tests/fakes/native-registry'
import { memoryWorkContextStore } from '@tests/fakes/work-context-store'
import { routeHarness } from '@tests/support/route-harness'
import { page } from './native-harness'

export const goal = { id: '5d0f2a52-35a1-4d5e-9a3b-2f4f0b0c1a01', section: 'goal', text: 'Git-Leiste im Seitenbereich' }

/** Ein Fenster in `/root`, eines in `/other`; der Anbieter bestätigt Anhänge. */
export function setup(...gates: ContextGate[]) {
  return setupWithStore(memoryWorkContextStore(), ...gates)
}

/** Derselbe Aufbau mit einem vorgegebenen Bestand, etwa zum erneuten Öffnen der SQLite-Datei. */
export async function setupWithStore(store: WorkContextStore, ...gates: ContextGate[]) {
  const a = page(1),
    other = page(3)
  const registry = {
    environmentOf: ({ id }: Pick<Page, 'id'>) => ({
      name: 'A',
      path: absolutePath(id === other.id ? '/other' : '/root')
    })
  }
  const provider = fakeNativeProvider('complete')
  const capabilities = provider.capabilities.bind(provider)
  vi.spyOn(provider, 'capabilities').mockImplementation(async () => {
    const reply = await capabilities()
    if ('reason' in reply) return reply
    return { value: { ...reply.value, features: { ...reply.value.features, attachments: 'confirmed' } } }
  })
  const data = nativeAppData()
  // Nach dem Anbieter kann das Sichern der Session scheitern (`persist` → `storage`).
  const saving = { broken: false }
  const update: typeof data.update = (file, change) => {
    if (saving.broken) return { ok: false, reason: 'io' }
    return data.update(file, change)
  }
  const sessions = createNativeSessions(memoryHistory({ ...data, update }), provider, fakeNativeFolders())
  onTestFinished(() => sessions.dispose())
  const root = { directoryId: 'id:/root' }
  const contexts = createWorkContexts(store, {
    kind: async () => undefined,
    readText: async () => undefined,
    realPath: async (path) => path,
    directoryId: async (path) => (path === '/root' ? root.directoryId : 'id:' + path)
  })
  const bound = await contexts.projectId('/root')
  if ('reason' in bound) throw new Error(bound.reason)
  const projectId = bound.value
  const made = await store.create(projectId, {
    operationId: crypto.randomUUID(),
    title: 'Git-Leiste',
    entries: [goal],
    provenance: { origin: 'user' },
    template: 'feature'
  })
  if (!('value' in made)) throw new Error('nicht angelegt')
  const id = made.value.id
  const [structure, access] = await Promise.all([store.structure(projectId, id), store.access(projectId, id)])
  if (!('value' in structure) || !('value' in access)) throw new Error('nicht lesbar')
  const attached = {
    revision: made.value.revision,
    digest: baseDigest(baseContext(made.value.entries, structure.value, access.value.sections))
  }
  const scopes = createConnectionScopes(vi.fn())
  const { call } = routeHarness<Page>((router) =>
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
      contexts.sourceGate,
      ...gates
    )
  )
  const opened = await call(native.open, 'fake', a)
  if ('reason' in opened) throw Error(opened.reason)
  const { sessionId, accountId } = opened.value.snapshot
  await store.attachSession(projectId, id, {
    session: sessionId,
    instance: 'fake',
    account: accountId,
    attached,
    origin: true
  })
  const draft = {
    sessionId,
    commandId: 'one',
    options: { model: 'm', effort: null, profile: 'read-only' as const },
    references: [],
    prompt: 'Los',
    workContext: { id, ...attached }
  }
  return { a, other, call, provider, store, contexts, projectId, draft, saving, accountId, root, data }
}

export async function reservedWithoutHistory(store = memoryWorkContextStore()) {
  const app = await setupWithStore(store)
  const { a, call, projectId, draft, accountId } = app
  const { sessionId, commandId, workContext } = draft
  const { id, ...attached } = workContext
  const other = await call(native.open, 'fake', a)
  if ('reason' in other) throw new Error(other.reason)
  const link = { session: other.value.snapshot.sessionId, instance: 'fake', account: accountId, attached, origin: true }
  expect(await store.attachSession(projectId, id, link)).toEqual({ value: true })
  const recipient = recipientOf({ sessionId, providerId: 'fake', accountId })
  const reservation = { session: sessionId, commandId, recipient, ...attached }
  expect(await store.reserveContext(projectId, id, reservation)).toMatchObject({ value: { kind: 'ready' } })
  return app
}

/** Eine weitere Akte als Quelle oder Übergabe vorbereiten, ohne sie bereits einem Auftrag zuzuordnen. */
export async function prepareAttachment(app: Awaited<ReturnType<typeof setup>>, kind: 'Quelle' | 'Übergabe') {
  const { store, contexts, projectId, accountId, draft } = app
  const { sessionId: session } = draft
  const identity = { sessionId: session, providerId: 'fake', accountId }
  const recipient = recipientOf(identity)
  const made = await store.create(projectId, {
    operationId: crypto.randomUUID(),
    title: 'Vorgeschichte',
    entries: [{ id: crypto.randomUUID(), section: 'goal', text: 'Bestehende Befehle prüfen' }],
    provenance: { origin: 'user' },
    template: 'feature'
  })
  if ('reason' in made) throw new Error(made.reason)
  const { id } = made.value
  if (kind === 'Quelle') {
    expect(await store.linkSource(projectId, session, id)).toEqual({ value: true })
    const preview = await store.sourcePreview(projectId, session, id)
    if ('reason' in preview) throw new Error(preview.reason)
    const { revision } = preview.value
    const sections = ['goal']
    const digest = sourceDigest(revision, selected(preview.value.sections, sections))
    const selection = { revision, sections, digest }
    expect(await store.prepareSource(projectId, id, recipient, selection)).toEqual({ value: true })
  } else {
    const material = await contexts.continuationMaterial('/root', id)
    if ('reason' in material) throw new Error(material.reason)
    const { text, basis } = material.value
    const input = { session: identity, source: 'alt', text, basis }
    expect(await contexts.bindContinuation('/root', id, input)).toEqual({ value: true })
  }
  async function expectSent(commandId: string) {
    const use = { session, contextId: id, outcome: 'sent' }
    if (kind === 'Quelle') {
      expect(await store.sources(projectId, session)).toMatchObject({ value: { uses: [{ ...use, commandId }] } })
    } else {
      expect(await store.continuations(projectId)).toMatchObject({ value: [use] })
    }
  }
  return { id, recipient, expectSent }
}

/** Nur SQLite kennt den Versand, der Verlauf der Session ist leer. */
export async function usedWithoutHistory(kind: 'Quelle' | 'Übergabe') {
  const app = await setup()
  const { store, projectId, draft } = app
  const { sessionId: session, commandId } = draft
  const { id, recipient, expectSent } = await prepareAttachment(app, kind)
  if (kind === 'Quelle') {
    const reserve = () => store.reserveSources(projectId, recipient, commandId)
    expect(await reserve()).toMatchObject({ value: { kind: 'reserved', items: [{ contextId: id }] } })
    expect(await store.settleSources(projectId, session, commandId, 'sent')).toEqual({ value: true })
    expect(await reserve()).toEqual({ value: { kind: 'repeat' } })
  } else {
    const reserve = () => store.reserveContinuation(projectId, { session, recipient, commandId })
    expect(await reserve()).toMatchObject({ value: { kind: 'ready', contextId: id } })
    expect(await store.settleContinuation(projectId, session, commandId, 'sent')).toEqual({ value: true })
    expect(await reserve()).toEqual({ value: { kind: 'repeat' } })
  }
  await expectSent(commandId)
  return { ...app, expectSent: () => expectSent(commandId) }
}
