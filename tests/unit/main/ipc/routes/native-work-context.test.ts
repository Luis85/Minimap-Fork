import { workContextDatabase } from '@src/main/adapters/sqlite/work-context-worker'
import { workContextClient, type WorkContextStore } from '@src/main/ports/work-context-store'
import { describe, expect, it, vi } from 'vitest'
import { native } from '@src/shared/contract/native'
import { windowStartReply } from '@src/main/ipc/routes/native-commands'
import { settledAs, unchanged, type Settle } from '@src/main/work-contexts/sessions'
import { BASE_ATTACHMENT } from '@src/shared/work-contexts/base-context'
import { deferred } from '@tests/support/deferred'
import { profileFolder } from '@tests/support/profile-folder'
import { goal, reservedWithoutHistory, setup, usedWithoutHistory } from './native-context-world'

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

  it('startet ohne Anhang bei vorübergehend belegter Projektbindung keinen bereits abgerechneten Auftrag', async () => {
    const { a, call, provider, store, contexts, projectId, draft } = await reservedWithoutHistory()
    const { workContext, ...plain } = draft
    const { sessionId: session, commandId } = plain
    expect(await store.settleContext(projectId, workContext.id, session, commandId, 'sent')).toEqual({ value: true })
    const before = await store.sessionLinks(projectId)
    expect(before).toMatchObject({ value: { uses: [{ session, commandId, outcome: 'sent' }] } })
    expect(await call(native.snapshot, session, a)).toMatchObject({ value: { history: [] } })

    const start = vi.spyOn(provider, 'start')
    // Nur die erste Projektabfrage scheitert. Weitere Prüfungen finden denselben Bestand wieder.
    const bind = vi.spyOn(store, 'bind').mockResolvedValueOnce({ reason: 'busy' })
    const reply = await call(native.start, plain, a)
    expect(bind.mock.calls[0]?.[0]).toMatchObject({ path: '/root' })
    expect.soft([{ reason: 'busy' }, { reason: 'unclear' }]).toContainEqual(reply)
    expect.soft(start).not.toHaveBeenCalled()
    expect(await contexts.projectId('/root')).toEqual({ value: projectId })
    expect(await store.sessionLinks(projectId)).toStrictEqual(before)
    expect(await call(native.snapshot, session, a)).toMatchObject({ value: { history: [] } })
  })

  describe.each(['Quelle', 'Übergabe'] as const)('Bereits übermittelte %s ohne Verlaufseintrag', (kind) => {
    it('meldet den Auftrag ohne Grundkontext als ungewiss und startet ihn nicht erneut', async () => {
      const { a, call, provider, store, projectId, draft, expectSent } = await usedWithoutHistory(kind)
      const { workContext: _old, ...plain } = draft
      expect(await call(native.snapshot, plain.sessionId, a)).toMatchObject({ value: { history: [] } })
      const before = await store.sessionLinks(projectId)
      const start = vi.spyOn(provider, 'start')
      expect.soft(await call(native.start, plain, a)).toStrictEqual({ reason: 'unclear' })
      expect.soft(start).not.toHaveBeenCalled()
      expect(await store.sessionLinks(projectId)).toStrictEqual(before)
      await expectSent()
      expect(await call(native.snapshot, plain.sessionId, a)).toMatchObject({ value: { history: [] } })
    })

    it('hält den neuen Grundkontext für die nächste Auftragskennung frei', async () => {
      const { a, call, provider, store, projectId, draft, expectSent } = await usedWithoutHistory(kind)
      const { id, ...attached } = draft.workContext
      const before = await store.sessionLinks(projectId)
      expect(before).toMatchObject({ value: { uses: [], links: [{ contextId: id, attached }] } })
      const start = vi.spyOn(provider, 'start')
      const reply = await call(native.start, draft, a)
      expect.soft([{ reason: 'wrong-request' }, { reason: 'unclear' }]).toContainEqual(reply)
      expect.soft(start).not.toHaveBeenCalled()
      expect(await store.sessionLinks(projectId)).toStrictEqual(before)
      await expectSent()

      expect(await call(native.start, { ...draft, commandId: 'two' }, a)).toHaveProperty('value')
      expect(start).toHaveBeenCalledOnce()
      expect(start.mock.calls[0]![0].references).toEqual([{ kind: 'attachment', name: BASE_ATTACHMENT }])
      expect(await store.sessionLinks(projectId)).toMatchObject({
        value: { uses: [{ commandId: 'two', contextId: id, outcome: 'sent' }] }
      })
    })
  })

  it.each(['falscher Prüfsumme', 'fehlendem Grundkontext'])(
    'verweigert die alte Bestätigung bei %s unter derselben Kennung',
    async (change) => {
      const { a, call, provider, store, projectId, draft } = await setup()
      const start = vi.spyOn(provider, 'start')
      const accepted = await call(native.start, draft, a)
      expect(accepted).toHaveProperty('value')
      expect(start.mock.calls[0]![0].references).toEqual([{ kind: 'attachment', name: BASE_ATTACHMENT }])
      const before = await store.sessionLinks(projectId)
      expect(before).toMatchObject({ value: { uses: [{ commandId: draft.commandId, outcome: 'sent' }] } })
      const { workContext, ...plain } = draft
      const digest = '0'.repeat(16)
      expect(digest).not.toBe(workContext.digest)
      const changed = change === 'falscher Prüfsumme' ? { ...plain, workContext: { ...workContext, digest } } : plain
      expect.soft(await call(native.start, changed, a)).toStrictEqual({ reason: 'wrong-request' })
      expect(await call(native.start, draft, a)).toEqual(accepted)
      expect(start).toHaveBeenCalledOnce()
      expect(await store.sessionLinks(projectId)).toStrictEqual(before)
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
    const { a, call, provider, store, projectId, draft } = await setup({
      async prepare(_item, input) {
        return input.references.length ? { reason: 'wrong-request' } : unchanged(input)
      }
    })
    const start = vi.spyOn(provider, 'start')
    const { workContext, ...first } = { ...draft, commandId: 'x' }
    const { entered, release } = pauseReservation(store)
    const repeated = { ...first, workContext }
    const pending = call(native.start, repeated, a)
    try {
      await Promise.race([entered.promise, pending])
      expect(await store.sessionLinks(projectId)).toMatchObject({
        value: { uses: [{ commandId: first.commandId, contextId: workContext.id, outcome: 'pending' }] }
      })
      expect.soft(await call(native.start, repeated, a)).toStrictEqual({ reason: 'busy' })
      expect.soft(await call(native.start, first, a)).toStrictEqual({ reason: 'busy' })
      expect(start).not.toHaveBeenCalled()
    } finally {
      release.resolve()
    }
    expect(await pending).toStrictEqual({ reason: 'wrong-request' })
    // Nach der Ablehnung ist die Kennung frei. Die Bestätigung für den
    // Auftrag ohne Anhang darf nicht mehr für den mit Anhang gelten.
    expect(await call(native.start, first, a)).toMatchObject({
      value: { snapshot: { phase: 'free', lastRun: { result: { kind: 'completed' } } } }
    })
    expect(start.mock.calls[0]![0].references).toEqual([])
    expect(await call(native.start, repeated, a)).toStrictEqual({ reason: 'wrong-request' })
    expect(start).toHaveBeenCalledOnce()
    const { id, ...attached } = workContext
    expect(await store.sessionLinks(projectId)).toMatchObject({
      value: { uses: [], links: [{ contextId: id, attached }] }
    })
  })

  it('achtet auch ohne laufenden Aufruf auf die noch offene Vormerkung der Kennung', async () => {
    const { a, call, provider, store, projectId, draft } = await reservedWithoutHistory()
    const { workContext, ...plain } = draft
    const start = vi.spyOn(provider, 'start')
    const before = await store.sessionLinks(projectId)
    expect(before).toMatchObject({
      value: { uses: [{ commandId: plain.commandId, contextId: workContext.id, outcome: 'pending' }] }
    })
    expect(await call(native.start, draft, a)).toStrictEqual({ reason: 'busy' })
    expect(await call(native.start, plain, a)).toStrictEqual({ reason: 'busy' })
    expect(start).not.toHaveBeenCalled()
    expect(await store.sessionLinks(projectId)).toStrictEqual(before)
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

  it('lässt nach einer Ablehnung des Anbieters keinen Verwendungsbeleg zurück', async () => {
    const { a, call, provider, store, projectId, draft } = await setup()
    vi.spyOn(provider, 'start').mockResolvedValueOnce({ reason: 'permission-required' })
    expect(await call(native.start, draft, a)).toMatchObject({ reason: 'permission-required' })
    expect(await store.sessionLinks(projectId)).toMatchObject({ value: { uses: [], links: [{ attached: {} }] } })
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
    vi.spyOn(provider, 'start').mockImplementationOnce((input) => {
      saving.broken = true
      return original(input)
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
