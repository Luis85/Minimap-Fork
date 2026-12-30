import { jsonNativeHistory } from '@src/main/adapters/app-data/native-history'
import { workContextDatabase } from '@src/main/adapters/sqlite/work-context-worker'
import { workContextClient, type WorkContextStore } from '@src/main/ports/work-context-store'
import { describe, expect, it, vi } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import { native } from '@src/shared/contract/native'
import { routeNative } from '@src/main/ipc/routes/native'
import { windowStartReply } from '@src/main/ipc/routes/native-commands'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import { testNativeSessions as createNativeSessions } from '@tests/fakes/native-registry'
import type { WindowConnection as Page } from '@src/main/ports/connection'
import {
  contextGate,
  recipientOf,
  settledAs,
  unchanged,
  type ContextGate,
  type Settle
} from '@src/main/work-contexts/sessions'
import { BASE_ATTACHMENT, baseContext, baseDigest } from '@src/shared/work-contexts/base-context'
import { fakeNativeFolders } from '@tests/fakes/native-folders'
import { nativeAppData } from '@tests/fakes/native-app-data'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { memoryWorkContextStore } from '@tests/fakes/work-context-store'
import { deferred } from '@tests/support/deferred'
import { profileFolder } from '@tests/support/profile-folder'
import { routeHarness } from '@tests/support/route-harness'
import { page } from './native-harness'

const facts = { kind: 'git', path: '/root', folder: 'f', anchor: 'g', anchorPath: '/root/.git' } as const
const goal = { id: '5d0f2a52-35a1-4d5e-9a3b-2f4f0b0c1a01', section: 'goal', text: 'Git-Leiste im Seitenbereich' }

/** Ein Fenster in `/root`, eines in `/other`; der Anbieter bestätigt Anhänge. */
function setup(...gates: ContextGate[]) {
  return setupWithStore(memoryWorkContextStore(), ...gates)
}

async function setupWithStore(store: WorkContextStore, ...gates: ContextGate[]) {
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
  const sessions = createNativeSessions(jsonNativeHistory({ ...data, update }), provider, fakeNativeFolders())
  const bound = await store.bind(facts)
  if (!('value' in bound) || bound.value.kind !== 'bound') throw new Error('nicht gebunden')
  const projectId = bound.value.projectId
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
      contextGate(store, async () => ({ projectId })),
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
  return { a, other, call, provider, store, projectId, draft, saving, accountId }
}

async function reservedWithoutHistory(store = memoryWorkContextStore()) {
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

async function expectNoReplay(app: Awaited<ReturnType<typeof setup>>, outcome: 'sent' | 'unclear') {
  const { a, call, provider, store, projectId, draft } = app
  const {
    sessionId: session,
    commandId,
    workContext: { id: contextId, revision }
  } = draft
  const before = await store.sessionLinks(projectId)
  expect(before).toMatchObject({ value: { uses: [{ session, commandId, contextId, revision, outcome }] } })
  expect(await call(native.snapshot, session, a)).toMatchObject({ value: { history: [] } })
  const start = vi.spyOn(provider, 'start')
  const { workContext: _old, ...plain } = draft
  for (const input of [draft, plain]) {
    expect.soft(await call(native.start, input, a)).toStrictEqual({ reason: 'unclear' })
    expect.soft(start).not.toHaveBeenCalled()
    expect(await store.sessionLinks(projectId)).toStrictEqual(before)
  }
}

/** Die Vormerkung steht schon in SQLite, nur die Antwort an den ersten Start wartet. */
function pauseReservation(store: WorkContextStore) {
  const entered = deferred<void>()
  const release = deferred<void>()
  const reserve = store.reserveContext.bind(store)
  vi.spyOn(store, 'reserveContext').mockImplementationOnce(async (...args) => {
    const reserved = await reserve(...args)
    entered.resolve()
    await release.promise
    return reserved
  })
  return { entered, release }
}

describe('Nativer Auftrag mit Grundkontext (Ticket 58)', () => {
  it('wertet nur den widerspruchsfreien Beleg derselben Kennung und desselben Grundes aus', async () => {
    const { a, call, draft } = await setup()
    const read = await call(native.snapshot, draft.sessionId, a)
    if ('reason' in read) throw new Error(read.reason)
    const refusal = { reason: 'permission-required' as const }
    const row = { ...refusal, commandId: draft.commandId }
    const entry = { conversation: read.value, refusals: [row] }
    expect(windowStartReply(refusal, row.commandId, entry)).toStrictEqual({
      ...refusal,
      refusedCommandId: row.commandId
    })
    expect(windowStartReply(refusal, 'andere', entry)).toStrictEqual(refusal)
    expect(windowStartReply({ reason: 'storage' }, row.commandId, entry)).toStrictEqual({ reason: 'storage' })
    const history = [{ commandId: row.commandId, prompt: draft.prompt, events: [] }]
    const unclear = { ...entry, conversation: { ...read.value, history } }
    expect(windowStartReply(refusal, row.commandId, unclear)).toStrictEqual(refusal)
    expect(windowStartReply(refusal, row.commandId, { ...entry, refusals: [row, row] })).toStrictEqual(refusal)
    for (const reason of ['unclear', 'timeout', 'connection-lost', 'invalid-result'] as const) {
      const ambiguous = { ...entry, refusals: [{ ...row, reason }] }
      expect(windowStartReply({ reason }, row.commandId, ambiguous)).toStrictEqual({ reason })
    }
  })

  it('öffnet ohne Auftrag und übergibt den Kontext erst mit dem gesendeten Auftrag', async () => {
    const { a, call, provider, store, projectId, draft } = await setup()
    const start = vi.spyOn(provider, 'start')
    // Öffnen allein (Schnellstart, Fokus, „Teile deine Gedanken“) startet keinen Auftrag.
    expect(start).not.toHaveBeenCalled()
    expect(await store.sessionLinks(projectId)).toMatchObject({ value: { uses: [] } })
    expect(await call(native.start, draft, a)).toMatchObject({ value: {} })
    expect(start).toHaveBeenCalledOnce()
    const sent = start.mock.calls[0]![0]
    expect(sent.references).toEqual([{ kind: 'attachment', name: BASE_ATTACHMENT }])
    expect(sent.contents?.[0]?.text).toContain('Git-Leiste im Seitenbereich')
    expect(await store.sessionLinks(projectId)).toMatchObject({ value: { uses: [{ outcome: 'sent' }] } })
  })

  it.each(['Anderer Text', 'Los'])(
    'verbraucht den frisch angehängten Grundkontext nicht für eine alte Bestätigung mit Text „%s“',
    async (prompt) => {
      const { a, call, provider, store, projectId, draft } = await setup()
      const start = vi.spyOn(provider, 'start')
      const { workContext, ...first } = draft
      expect(await call(native.start, { ...first, prompt }, a)).toHaveProperty('value')
      expect(start).toHaveBeenCalledOnce()
      expect(start.mock.calls[0]![0].references).toEqual([])

      const repeated = await call(native.start, draft, a)
      expect.soft(repeated).toStrictEqual({ reason: 'wrong-request' })
      expect(start).toHaveBeenCalledOnce()
      expect(await store.sessionLinks(projectId)).toMatchObject({
        value: { uses: [], links: [{ attached: { revision: workContext.revision, digest: workContext.digest } }] }
      })

      const next = { ...draft, commandId: 'two' }
      expect(await call(native.start, next, a)).toHaveProperty('value')
      expect(await call(native.start, next, a)).toHaveProperty('value')
      expect(start).toHaveBeenCalledTimes(2)
      expect(start.mock.calls[1]![0].references).toEqual([{ kind: 'attachment', name: BASE_ATTACHMENT }])
      expect(await store.sessionLinks(projectId)).toMatchObject({ value: { uses: [{ outcome: 'sent' }] } })
    }
  )

  it.each(['unclear', 'sent'] as const)(
    'startet den in SQLite als %s abgerechneten Auftrag bei fehlendem Verlaufseintrag nicht erneut',
    async (outcome) => {
      const app = await reservedWithoutHistory()
      const { workContext, sessionId, commandId } = app.draft
      const settled = await app.store.settleContext(app.projectId, workContext.id, sessionId, commandId, outcome)
      expect(settled).toEqual({ value: true })
      await expectNoReplay(app, outcome)
    }
  )

  it('startet eine verwaiste Vormerkung nach dem Neustart ohne Verlaufseintrag nicht erneut', async () => {
    const execute = workContextDatabase(profileFolder().file('work-contexts.sqlite'))
    const store = workContextClient(async (request) => execute(structuredClone(request)))
    try {
      const app = await reservedWithoutHistory(store)
      // Ein neuer Zugriff öffnet die Datei wieder und rechnet die verwaiste Vormerkung ab.
      expect(execute({ op: 'close' })).toBe(true)
      await expectNoReplay(app, 'unclear')
    } finally {
      await store.close()
    }
  })

  it('meldet die parallele Wiederholung als belegt, solange der neue Grundkontext vorgemerkt ist', async () => {
    const { a, call, provider, store, projectId, draft } = await setup()
    const start = vi.spyOn(provider, 'start')
    const { workContext, ...first } = { ...draft, commandId: 'x' }
    expect(await call(native.start, first, a)).toMatchObject({
      value: { snapshot: { phase: 'free', lastRun: { result: { kind: 'completed' } } } }
    })
    expect(start.mock.calls[0]![0].references).toEqual([])

    const { entered, release } = pauseReservation(store)
    const repeated = { ...first, workContext }
    const pending = call(native.start, repeated, a)
    try {
      await Promise.race([entered.promise, pending])
      expect(await store.sessionLinks(projectId)).toMatchObject({
        value: { uses: [{ commandId: first.commandId, contextId: workContext.id, outcome: 'pending' }] }
      })
      expect.soft(await call(native.start, repeated, a)).toStrictEqual({ reason: 'busy' })
    } finally {
      release.resolve()
    }
    expect(await pending).toStrictEqual({ reason: 'wrong-request' })
    expect(start).toHaveBeenCalledOnce()
    const { id, ...attached } = workContext
    expect(await store.sessionLinks(projectId)).toMatchObject({
      value: { uses: [], links: [{ contextId: id, attached }] }
    })
  })

  it('übergibt den vorgemerkten Grundkontext auch bei einer zweiten Auftragskennung nur einmal (D22)', async () => {
    const { a, call, provider, store, projectId, draft } = await setup()
    const start = vi.spyOn(provider, 'start')
    const { entered, release } = pauseReservation(store)
    const use = { commandId: draft.commandId, contextId: draft.workContext.id, revision: draft.workContext.revision }
    const first = call(native.start, draft, a)
    try {
      await Promise.race([entered.promise, first])
      const before = await store.sessionLinks(projectId)
      expect(before).toMatchObject({ value: { uses: [{ ...use, outcome: 'pending' }] } })
      expect(start).not.toHaveBeenCalled()

      const second = await call(native.start, { ...draft, commandId: 'two' }, a)
      expect.soft(second).toHaveProperty('reason')
      expect.soft(start).not.toHaveBeenCalled()
      expect.soft(await store.sessionLinks(projectId)).toStrictEqual(before)
    } finally {
      release.resolve()
    }
    expect.soft(await first).toHaveProperty('value')
    expect.soft(start.mock.calls.map(([{ references, contents }]) => ({ references, contents }))).toEqual([
      {
        references: [{ kind: 'attachment', name: BASE_ATTACHMENT }],
        contents: [{ index: 0, text: expect.stringContaining(goal.text) }]
      }
    ])
    expect(await store.sessionLinks(projectId)).toMatchObject({ value: { uses: [{ ...use, outcome: 'sent' }] } })
  })

  it('bestätigt den unveränderten Auftrag erneut und lässt die neu gewählte Wissensquelle vorgemerkt', async () => {
    let selected = false
    const settle = vi.fn<Settle>(async () => undefined)
    const { a, call, provider, draft } = await setup({
      async prepare(_item, input) {
        if (!selected) return unchanged(input)
        const source = { name: 'quelle.md', text: 'Wissen' }
        const references = [...input.references, { kind: 'attachment' as const, name: source.name }]
        return { draft: { ...input, references, attachments: [source] }, allowed: async () => true, settle }
      }
    })
    const start = vi.spyOn(provider, 'start')
    const { workContext: _, ...input } = { ...draft, commandId: 'x' }
    const confirmed = await call(native.start, input, a)
    expect(confirmed).toHaveProperty('value')
    expect(start.mock.calls[0]![0].references).toEqual([])

    selected = true
    expect.soft(await call(native.start, input, a)).toStrictEqual(confirmed)
    expect(start).toHaveBeenCalledOnce()
    expect(settle).toHaveBeenCalledOnce()
    const [reply, handedOver] = settle.mock.calls[0]!
    expect(handedOver).toBe(false)
    expect(settledAs(reply, handedOver)).toBe('refused')
  })

  it('verbraucht den frisch angehängten Grundkontext nicht für einen ungewissen Auftrag ohne Anhang', async () => {
    const { a, call, provider, store, projectId, draft } = await setup()
    const start = vi.spyOn(provider, 'start').mockResolvedValueOnce({ reason: 'timeout' })
    const { workContext, ...first } = draft
    expect(await call(native.start, first, a)).toStrictEqual({ reason: 'unclear' })
    expect(await call(native.start, first, a)).toStrictEqual({ reason: 'unclear' })
    expect(start.mock.calls[0]![0].references).toEqual([])

    expect.soft(await call(native.start, draft, a)).toStrictEqual({ reason: 'wrong-request' })
    expect(start).toHaveBeenCalledOnce()
    expect(await store.sessionLinks(projectId)).toMatchObject({
      value: { uses: [], links: [{ attached: { revision: workContext.revision, digest: workContext.digest } }] }
    })
  })

  it.each(['anderem Arbeitsstand', 'neuer Revision'])(
    'bestätigt denselben Auftrag mit %s nicht erneut',
    async (change) => {
      const { a, call, provider, store, projectId, draft, accountId } = await setup()
      const start = vi.spyOn(provider, 'start')
      expect(await call(native.start, draft, a)).toHaveProperty('value')

      // Gleicher Grundtext und damit gleiche Prüfsumme. Nur Kennung oder Revision wechselt.
      const first = draft.workContext
      const input = {
        operationId: crypto.randomUUID(),
        title: 'Neue Git-Leiste',
        provenance: { origin: 'user' as const }
      }
      const next =
        change === 'anderem Arbeitsstand'
          ? await store.create(projectId, { ...input, entries: [goal], template: 'feature' })
          : await store.update(projectId, first.id, { ...input, base: first.revision, changes: [] })
      if ('reason' in next) throw new Error(next.reason)
      const { id, revision } = next.value
      const attached = { revision, digest: first.digest }
      const link = { session: draft.sessionId, instance: 'fake', account: accountId, attached, origin: false }
      expect(await store.attachSession(projectId, id, link)).toEqual({ value: true })

      const changed = { ...draft, workContext: { id, ...attached } }
      expect.soft(await call(native.start, changed, a)).toStrictEqual({ reason: 'wrong-request' })
      expect(start).toHaveBeenCalledOnce()
      expect(await store.sessionLinks(projectId)).toMatchObject({
        value: { uses: [{ contextId: first.id, revision: first.revision, outcome: 'sent' }] }
      })
      expect(await call(native.start, { ...changed, commandId: 'two' }, a)).toHaveProperty('value')
      expect(start).toHaveBeenCalledTimes(2)
      expect(start.mock.calls[1]![0].references).toEqual([{ kind: 'attachment', name: BASE_ATTACHMENT }])
    }
  )

  it('schickt nach einem Projektwechsel nichts an die Session im vorigen Projekt (D50)', async () => {
    const { other, call, provider, store, projectId, draft } = await setup()
    const start = vi.spyOn(provider, 'start')
    expect(await call(native.start, draft, other)).toEqual({ reason: 'missing' })
    expect(start).not.toHaveBeenCalled()
    expect(await store.sessionLinks(projectId)).toMatchObject({ value: { uses: [] } })
  })

  it('belegt die endgültige Ablehnung des zuvor sichtbaren Auftrags mit dessen Kennung', async () => {
    const { a, call, provider, store, projectId, draft } = await setup()
    const entered = deferred<void>()
    const reply = deferred<{ reason: 'permission-required' }>()
    const start = vi.spyOn(provider, 'start').mockImplementationOnce(() => {
      entered.resolve()
      return reply.promise
    })
    const pending = call(native.start, draft, a)
    await Promise.race([entered.promise, pending])
    try {
      expect(await call(native.snapshot, draft.sessionId, a)).toMatchObject({
        value: { history: [{ commandId: draft.commandId, events: [] }] }
      })
    } finally {
      reply.resolve({ reason: 'permission-required' })
    }
    expect(await pending).toStrictEqual({ reason: 'permission-required', refusedCommandId: draft.commandId })
    expect(await call(native.snapshot, draft.sessionId, a)).toMatchObject({ value: { history: [] } })
    expect(start).toHaveBeenCalledOnce()
    expect(await store.sessionLinks(projectId)).toMatchObject({ value: { uses: [], links: [{ attached: {} }] } })
  })

  it('meldet einen Start mit Zeitüberschreitung ohne Ablehnungsbeleg als ungewiss', async () => {
    const { a, call, provider, store, projectId, draft } = await setup()
    const start = vi.spyOn(provider, 'start').mockResolvedValue({ reason: 'timeout' })
    expect(await call(native.start, draft, a)).toStrictEqual({ reason: 'unclear' })
    expect(await store.sessionLinks(projectId)).toMatchObject({ value: { uses: [{ outcome: 'unclear' }] } })
    expect(start).toHaveBeenCalledOnce()

    expect(await call(native.start, draft, a)).toStrictEqual({ reason: 'unclear' })
    expect(start).toHaveBeenCalledOnce()
  })

  it('rechnet einen angenommenen, aber nicht gesicherten Auftrag als ungewiss ab und hängt nichts erneut an (D22)', async () => {
    const { a, call, provider, store, projectId, draft, saving } = await setup()
    const original = provider.start.bind(provider)
    vi.spyOn(provider, 'start').mockImplementationOnce(async (input) => {
      const reply = await original(input)
      saving.broken = true
      return reply
    })
    expect(await call(native.start, draft, a)).toEqual({ reason: 'storage' })
    const links = await store.sessionLinks(projectId)
    expect(links).toMatchObject({ value: { uses: [{ outcome: 'unclear' }] } })
    if (!('value' in links)) throw new Error('nicht lesbar')
    // Der Anhang ist verbraucht: Der nächste Auftrag trägt ihn nicht noch einmal.
    expect(links.value.links[0]?.attached).toBeUndefined()
  })

  it('rechnet einen Speicherfehler vor dem Anbieter als abgelehnt ab: Der Anhang bleibt, nichts ist belegt', async () => {
    const { a, call, provider, store, projectId, draft, saving } = await setup()
    const start = vi.spyOn(provider, 'start')
    saving.broken = true
    expect(await call(native.start, draft, a)).toEqual({ reason: 'storage' })
    expect(start).not.toHaveBeenCalled()
    const links = await store.sessionLinks(projectId)
    expect(links).toMatchObject({ value: { uses: [] } })
    if (!('value' in links)) throw new Error('nicht lesbar')
    expect(links.value.links[0]?.attached).toBeDefined()
    // Kein Verbrauch: Nach der Reparatur trägt der nächste Auftrag den Anhang genau einmal.
    saving.broken = false
    expect(await call(native.start, { ...draft, commandId: 'two' }, a)).toMatchObject({ value: {} })
    expect(start).toHaveBeenCalledOnce()
    expect(start.mock.calls[0]![0].references).toEqual([{ kind: 'attachment', name: BASE_ATTACHMENT }])
    expect(await store.sessionLinks(projectId)).toMatchObject({ value: { uses: [{ outcome: 'sent' }] } })
  })

  it('rechnet einen Auftrag, dessen Start wirft, als ungewiss ab statt ihn offen zu lassen', async () => {
    const { a, call, provider, store, projectId, draft } = await setup()
    vi.spyOn(provider, 'start').mockRejectedValueOnce(new Error('Pipe gebrochen'))
    await call(native.start, draft, a).catch(() => undefined)
    const links = await store.sessionLinks(projectId)
    expect(links).toMatchObject({ value: { uses: [{ outcome: 'unclear' }] } })
    if (!('value' in links)) throw new Error('nicht lesbar')
    expect(links.value.links[0]?.attached).toBeUndefined()
  })

  it('meldet eine Sperre des Arbeitsstands vor der Übergabe als neu zu prüfen, nicht als Frage des Profils (P1-5)', async () => {
    const { a, call, provider, store, projectId, draft } = await setup()
    const start = vi.spyOn(provider, 'start')
    vi.spyOn(store, 'check').mockResolvedValue({ reason: 'denied', cause: 'revoked' })
    expect(await call(native.start, draft, a)).toEqual({ reason: 'wrong-request' })
    expect(start).not.toHaveBeenCalled()
    expect(await store.sessionLinks(projectId)).toMatchObject({ value: { uses: [] } })
  })
})
