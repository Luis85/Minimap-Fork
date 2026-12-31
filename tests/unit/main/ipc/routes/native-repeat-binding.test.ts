/** Wiederholte native Aufträge bei belegter oder gewechselter Projektbindung. */
import { describe, expect, it, vi } from 'vitest'
import { workContextDatabase } from '@src/main/adapters/sqlite/work-context-worker'
import { workContextClient, type WorkContextStore } from '@src/main/ports/work-context-store'
import { MAX_ATTACHMENTS } from '@src/shared/sessions/native-context'
import { unchanged } from '@src/main/work-contexts/sessions'
import { native, type NativeDraft } from '@src/shared/contract/native'
import { BASE_ATTACHMENT, baseContext, baseDigest } from '@src/shared/work-contexts/base-context'
import { CONTINUATION_ATTACHMENT } from '@src/shared/work-contexts/continuations'
import { sourceAttachment } from '@src/shared/work-contexts/sources'
import { deferred } from '@tests/support/deferred'
import { profileFolder } from '@tests/support/profile-folder'
import { goal, prepareAttachment, setup, setupWithStore, usedWithoutHistory } from './native-context-world'

// Der bisherige Versand bindet das Projekt für Grundkontext, Übergabe und dann Quelle.
// Erkennt er die Kennung früher, muss er die belegte Stelle gar nicht mehr erreichen.
const binding = { Übergabe: 2, Quelle: 3 }

function blockBinding(store: WorkContextStore, position: number | 'all') {
  const bind = store.bind.bind(store)
  let attempt = 0
  return vi.spyOn(store, 'bind').mockImplementation(async (facts) => {
    attempt++
    if (position === 'all' || attempt === position) return { reason: 'busy' } as const
    return bind(facts)
  })
}

describe.each(['Quelle', 'Übergabe'] as const)('Bereits gesendete %s ohne Verlaufseintrag', (kind) => {
  describe.each([
    { scope: 'alle Bindungen', position: 'all' },
    { scope: 'nur die Bindung der alten Nutzung', position: binding[kind] }
  ] as const)('$scope belegt', ({ position }) => {
    it.each(['ohne', 'mit'] as const)(
      'verhindert einen zweiten Start %s Angabe des neuen Arbeitsstands',
      async (mode) => {
        const { a, call, provider, store, projectId, draft, expectSent } = await usedWithoutHistory(kind)
        const { workContext, ...plain } = draft
        const { id, ...attached } = workContext
        const before = await store.sessionLinks(projectId)
        expect(before).toMatchObject({ value: { uses: [], links: [{ contextId: id, attached }] } })
        expect(await call(native.snapshot, draft.sessionId, a)).toMatchObject({ value: { history: [] } })

        const start = vi.spyOn(provider, 'start')
        const blocked = blockBinding(store, position)
        const reply = await call(native.start, mode === 'mit' ? draft : plain, a)
        blocked.mockRestore()
        // Ein ausdrücklich neu angehängter Stand ändert die Anfrage unter der alten Kennung.
        const reasons = [{ reason: 'busy' }, { reason: 'unclear' }]
        if (mode === 'mit') reasons.push({ reason: 'wrong-request' })
        expect.soft(reasons).toContainEqual(reply)
        expect.soft(start).not.toHaveBeenCalled()
        expect(await store.sessionLinks(projectId)).toStrictEqual(before)
        await expectSent()
        expect(await call(native.snapshot, draft.sessionId, a)).toMatchObject({ value: { history: [] } })

        const next = { ...draft, commandId: 'two' }
        const accepted = await call(native.start, next, a)
        expect(accepted).toHaveProperty('value')
        expect(await call(native.start, next, a)).toEqual(accepted)
        expect(start).toHaveBeenCalledOnce()
        expect(start.mock.calls[0]![0].references).toEqual([{ kind: 'attachment', name: BASE_ATTACHMENT }])
        expect(start.mock.calls[0]![0].contents?.[0]?.text).toContain(goal.text)
        const after = await store.sessionLinks(projectId)
        expect(after).toMatchObject({
          value: {
            links: [{ contextId: id }],
            uses: [{ commandId: next.commandId, contextId: id, revision: attached.revision, outcome: 'sent' }]
          }
        })
        expect(after).not.toHaveProperty('value.links.0.attached')
        await expectSent()
      }
    )
  })
})

/** Ist auch die Abrechnung belegt, kann sie eine versehentliche Vormerkung nicht mehr zurücknehmen. */
async function repeatWhileBusy(
  app: Awaited<ReturnType<typeof setup>>,
  kind: 'Quelle' | 'Übergabe',
  input: NativeDraft
) {
  const { a, call, store } = app
  const bind = vi.spyOn(store, 'bind').mockResolvedValueOnce({ reason: 'busy' })
  const reserve = vi.spyOn(store, kind === 'Quelle' ? 'reserveSources' : 'reserveContinuation')
  const settle = vi.spyOn(store, kind === 'Quelle' ? 'settleSources' : 'settleContinuation')
  settle.mockResolvedValueOnce({ reason: 'busy' })
  try {
    const reply = await call(native.start, input, a)
    expect.soft(reserve).not.toHaveBeenCalled()
    return reply
  } finally {
    settle.mockRestore()
    reserve.mockRestore()
    bind.mockRestore()
  }
}

describe.each(['Quelle', 'Übergabe'] as const)('Nach der Bestätigung gewählte %s', (kind) => {
  it.each([0, MAX_ATTACHMENTS])(
    'lässt die Auswahl bei Wiederholung eines Auftrags mit %i Dateianhängen für den nächsten Auftrag frei',
    async (count) => {
      const app = await setup()
      const { a, call, store, projectId, provider, draft } = app
      const { workContext: _base, ...plain } = draft
      const attachments = Array.from({ length: count }, (_, i) => ({ name: `notiz-${i}.md`, text: `Notiz ${i}` }))
      const references = attachments.map(({ name }) => ({ kind: 'attachment' as const, name }))
      const input = count ? { ...plain, attachments, references } : plain
      const start = vi.spyOn(provider, 'start')
      const accepted = await call(native.start, input, a)
      expect(accepted).toHaveProperty('value')
      expect(start.mock.calls[0]![0].references).toEqual(references)

      const { id, expectSent } = await prepareAttachment(app, kind)
      const read = () =>
        kind === 'Quelle' ? store.sources(projectId, plain.sessionId) : store.continuations(projectId)
      const before = await read()
      if (kind === 'Quelle') {
        expect(before).toMatchObject({
          value: { sources: [{ contextId: id, prepared: { sections: ['goal'] } }], uses: [] }
        })
      } else {
        expect(before).toMatchObject({ value: [{ contextId: id, session: plain.sessionId }] })
        expect(before).not.toHaveProperty('value.0.outcome')
      }

      expect.soft(await repeatWhileBusy(app, kind, input)).toEqual(accepted)
      expect(start).toHaveBeenCalledOnce()
      expect(await store.commandUses(plain.sessionId, plain.commandId)).toEqual({ value: [] })
      expect(await read()).toStrictEqual(before)

      const next = { ...plain, commandId: 'two' }
      expect(await call(native.start, next, a)).toHaveProperty('value')
      expect(start).toHaveBeenCalledTimes(2)
      const name = kind === 'Quelle' ? sourceAttachment(id) : CONTINUATION_ATTACHMENT
      expect(start.mock.calls[1]![0].references).toEqual([{ kind: 'attachment', name }])
      expect(await store.commandUses(next.sessionId, next.commandId)).toMatchObject({ value: [{ outcome: 'sent' }] })
      await expectSent(next.commandId)
    }
  )
})

it('verweigert die alte Bestätigung des Grundkontexts nach einem Projektwechsel am selben Pfad', async () => {
  const { a, call, store, projectId, provider, draft, contexts, root } = await setup()
  const start = vi.spyOn(provider, 'start')
  expect(await call(native.start, draft, a)).toHaveProperty('value')
  const before = await store.sessionLinks(projectId)
  expect(before).toMatchObject({ value: { uses: [{ contextId: draft.workContext.id, outcome: 'sent' }] } })

  root.directoryId = 'id:/neu'
  expect(await contexts.projectId('/root')).toEqual({ reason: 'relink', cause: 'path-reused' })
  expect(await contexts.relink('/root', { kind: 'new' })).toEqual({ value: true })
  const current = await contexts.projectId('/root')
  if ('reason' in current) throw new Error(current.reason)
  expect(current.value).not.toBe(projectId)

  const reply = await call(native.start, draft, a)
  expect.soft([{ reason: 'missing' }, { reason: 'wrong-request' }]).toContainEqual(reply)
  expect(start).toHaveBeenCalledOnce()
  expect(await store.sessionLinks(projectId)).toStrictEqual(before)
  expect(await store.sessionLinks(current.value)).toMatchObject({ value: { uses: [], links: [] } })
})

it('behält den neuen Grundkontext nach einer alten Bestätigung auch bei belegter Abrechnung und erneutem Öffnen', async () => {
  const execute = workContextDatabase(profileFolder().file('work-contexts.sqlite'))
  const store = workContextClient(async (request) => execute(structuredClone(request)))
  try {
    const { a, call, contexts, projectId, provider, draft } = await setupWithStore(store)
    const { workContext, ...plain } = draft
    const { id, ...attached } = workContext
    const session = draft.sessionId
    const start = vi.spyOn(provider, 'start')
    expect(await call(native.start, plain, a)).toHaveProperty('value')
    expect(start.mock.calls[0]![0].references).toEqual([])

    const read = async () => ({
      project: await contexts.projectId('/root'),
      sessions: await store.sessionLinks(projectId),
      access: await store.access(projectId, id)
    })
    const before = await read()
    expect(before).toMatchObject({
      project: { value: projectId },
      sessions: { value: { uses: [], links: [{ session, contextId: id, attached }] } },
      access: { value: { grants: [] } }
    })

    const reserve = vi.spyOn(store, 'reserveContext')
    const settle = vi.spyOn(store, 'settleContext').mockResolvedValueOnce({ reason: 'busy' })
    try {
      expect.soft(await call(native.start, draft, a)).toStrictEqual({ reason: 'wrong-request' })
      expect.soft(reserve).not.toHaveBeenCalled()
      expect.soft(start).toHaveBeenCalledOnce()
    } finally {
      settle.mockRestore()
      reserve.mockRestore()
    }

    // Beim Wiederöffnen würde eine verwaiste Vormerkung den Anhang als ungewiss verbrauchen.
    expect.soft(await read()).toStrictEqual(before)
    expect(execute({ op: 'close' })).toBe(true)
    expect.soft(await read()).toStrictEqual(before)

    const next = { ...draft, commandId: 'two' }
    const reply = await call(native.start, next, a)
    expect(reply).toHaveProperty('value')
    expect(await call(native.start, next, a)).toEqual(reply)
    expect(start).toHaveBeenCalledTimes(2)
    expect(start.mock.calls[1]![0]).toMatchObject({
      references: [{ kind: 'attachment', name: BASE_ATTACHMENT }],
      contents: [{ index: 0, text: expect.stringContaining(goal.text) }]
    })
    const after = await read()
    expect(after).toMatchObject({
      sessions: {
        value: {
          links: [{ session, contextId: id }],
          uses: [{ session, commandId: next.commandId, contextId: id, revision: attached.revision, outcome: 'sent' }]
        }
      },
      access: { value: { grants: [{ session, scope: 'session', use: 'target' }] } }
    })
    expect(after).not.toHaveProperty('sessions.value.links.0.attached')
  } finally {
    await store.close()
  }
})

it('verliert bei gleichzeitiger Wiederholung mit Anhang auch nach belegter Abrechnung keinen Arbeitsstand', async () => {
  const execute = workContextDatabase(profileFolder().file('work-contexts.sqlite'))
  const store = workContextClient(async (request) => execute(structuredClone(request)))
  const waiting = deferred<void>()
  const resume = deferred<void>()
  const entered = deferred<void>()
  const release = deferred<void>()
  try {
    const { a, call, projectId, provider, draft } = await setupWithStore(store, {
      async prepare(_item, input) {
        if (!input.references.length) {
          waiting.resolve()
          await resume.promise
        }
        return unchanged(input)
      }
    })
    const { workContext, ...plain } = draft
    const before = await store.sessionLinks(projectId)
    expect(before).toMatchObject({ value: { uses: [], links: [{ contextId: workContext.id }] } })
    const start = vi.spyOn(provider, 'start')
    const original = call(native.start, plain, a)
    await Promise.race([waiting.promise, original])
    expect(start).not.toHaveBeenCalled()

    // Beide Anfragen beginnen, ehe die erste im Verlauf steht. Ein Fehler
    // beim Zurückgeben darf keinen Anhang dem falschen Auftrag zuordnen.
    const reserve = store.reserveContext.bind(store)
    const reserving = vi.spyOn(store, 'reserveContext').mockImplementationOnce(async (...args) => {
      const result = await reserve(...args)
      entered.resolve()
      await release.promise
      return result
    })
    const settle = vi.spyOn(store, 'settleContext').mockResolvedValueOnce({ reason: 'busy' })
    const concurrent = call(native.start, draft, a)
    try {
      await Promise.race([entered.promise, concurrent])
      resume.resolve()
      expect(await original).toMatchObject({
        value: { snapshot: { phase: 'free', lastRun: { result: { kind: 'completed' } } } }
      })
      expect(start.mock.calls[0]![0].references).toEqual([])
      expect.soft(reserving).not.toHaveBeenCalled()
    } finally {
      release.resolve()
    }
    expect.soft(await concurrent).toStrictEqual({ reason: 'busy' })
    expect.soft(settle).not.toHaveBeenCalled()
    settle.mockRestore()
    reserving.mockRestore()
    expect.soft(await store.sessionLinks(projectId)).toStrictEqual(before)
    expect(execute({ op: 'close' })).toBe(true)
    expect.soft(await store.sessionLinks(projectId)).toStrictEqual(before)
    expect.soft(await call(native.start, draft, a)).toStrictEqual({ reason: 'wrong-request' })
    expect(start).toHaveBeenCalledOnce()
    expect(await call(native.start, { ...draft, commandId: 'two' }, a)).toHaveProperty('value')
    expect(start).toHaveBeenCalledTimes(2)
    expect(start.mock.calls[1]![0]).toMatchObject({
      references: [{ kind: 'attachment', name: BASE_ATTACHMENT }],
      contents: [{ index: 0, text: expect.stringContaining(goal.text) }]
    })
  } finally {
    resume.resolve()
    release.resolve()
    await store.close()
  }
})

/** Liest die neue Auswahl so nach, wie sie das Fenster zur Bestätigung anbietet. */
async function changedAttachment(
  { store, projectId, draft }: Awaited<ReturnType<typeof setup>>,
  field: 'title' | 'section',
  name: string
) {
  const { id, revision, digest } = draft.workContext
  const updated =
    field === 'section'
      ? await store.setSection(projectId, id, { section: goal.section, name, hidden: false, base: true })
      : await store.update(projectId, id, {
          operationId: crypto.randomUUID(),
          title: name,
          provenance: { origin: 'user' },
          base: revision,
          changes: []
        })
  if ('reason' in updated) throw new Error(updated.reason)
  const read = await store.read(projectId, id)
  const structure = await store.structure(projectId, id)
  const access = await store.access(projectId, id)
  if (!('value' in read && 'value' in structure && 'value' in access)) throw new Error('nicht lesbar')
  const base = baseContext(read.value.entries, structure.value, access.value.sections)
  const attached = { revision: read.value.revision, digest: baseDigest(base) }
  if (field === 'section') {
    expect(attached.revision).toBe(revision)
    expect(attached.digest).not.toBe(digest)
  } else {
    expect(updated.value).toMatchObject({ revision: attached.revision })
    expect(attached.revision).toBeGreaterThan(revision)
    expect(attached.digest).toBe(digest)
  }
  return attached
}

describe.each([
  { field: 'title', name: 'Neue Git-Leiste', change: 'neuer Revision und gleicher Prüfsumme' },
  { field: 'section', name: 'Neues Arbeitsziel', change: 'gleicher Revision und neuer Prüfsumme' }
] as const)('Grundkontext mit $change', ({ field, name }) => {
  it.each([
    { settlement: 'belegter Abrechnung und Neustart', outcome: 'unclear' },
    { settlement: 'verspäteter Bestätigung', outcome: 'sent' }
  ])('übergibt die neue Auswahl nach $settlement genau einmal', async ({ outcome }) => {
    const execute = workContextDatabase(profileFolder().file('work-contexts.sqlite'))
    const store = workContextClient(async (request) => execute(structuredClone(request)))
    const entered = deferred<void>()
    const release = deferred<void>()
    const settle = store.settleContext.bind(store)
    const delayed = vi.spyOn(store, 'settleContext')
    try {
      const app = await setupWithStore(store)
      const { a, call, projectId, provider, draft, accountId } = app
      const { sessionId: session, commandId, workContext } = draft
      const { id, revision, digest } = workContext
      const first = { session, contextId: id, commandId, revision }
      const start = vi.spyOn(provider, 'start')
      const restart = outcome === 'unclear'
      if (restart) delayed.mockResolvedValueOnce({ reason: 'busy' })
      else
        delayed.mockImplementationOnce(async (...args) => {
          entered.resolve()
          await release.promise
          return settle(...args)
        })
      const pending = call(native.start, draft, a)
      if (restart) await pending
      else await Promise.race([entered.promise, pending])
      expect(delayed).toHaveBeenCalledExactlyOnceWith(projectId, id, session, commandId, 'sent')
      expect(start).toHaveBeenCalledOnce()
      expect(start.mock.calls[0]![0].references).toEqual([{ kind: 'attachment', name: BASE_ATTACHMENT }])

      const original = start.mock.calls[0]![0].contents?.[0]?.text
      expect(original).toContain(goal.text)
      expect(original).not.toContain(name)
      const attached = await changedAttachment(app, field, name)
      const link = { session, instance: 'fake', account: accountId, attached, origin: false }
      const links = [{ session, contextId: id, attached }]
      const uses = [{ ...first, outcome: 'pending' }]
      if (field === 'section') {
        const before = await store.sessionLinks(projectId)
        expect(before).toMatchObject({
          value: { links: [{ session, contextId: id, attached: { revision, digest } }], uses }
        })
        expect(await store.attachSession(projectId, id, link)).toEqual({ reason: 'busy' })
        expect(await store.sessionLinks(projectId)).toStrictEqual(before)
      } else {
        expect(await store.attachSession(projectId, id, link)).toEqual({ value: true })
        expect(await store.sessionLinks(projectId)).toMatchObject({ value: { links, uses } })
      }

      release.resolve()
      expect(await pending).toHaveProperty('value')
      if (restart) expect(execute({ op: 'close' })).toBe(true)
      if (field === 'section') {
        const settled = await store.sessionLinks(projectId)
        expect(settled).toMatchObject({
          value: { links: [{ session, contextId: id }], uses: [{ ...first, outcome }] }
        })
        expect(settled).not.toHaveProperty('value.links.0.attached')
        expect(await store.attachSession(projectId, id, link)).toEqual({ value: true })
      }
      expect.soft(await store.sessionLinks(projectId)).toMatchObject({
        value: { links, uses: [{ ...first, outcome }] }
      })

      expect(start).toHaveBeenCalledOnce()
      const next = { ...draft, commandId: 'two', workContext: { id, ...attached } }
      const accepted = await call(native.start, next, a)
      expect(accepted).toHaveProperty('value')
      expect(await call(native.start, next, a)).toEqual(accepted)
      expect(start).toHaveBeenCalledTimes(2)
      const sent = start.mock.calls[1]![0].contents?.[0]?.text
      expect(sent).toContain(name)
      expect(sent).toContain(goal.text)
      const after = await store.sessionLinks(projectId)
      expect(after).toMatchObject({
        value: {
          links: [{ session, contextId: id }],
          uses: [
            { ...first, outcome },
            { session, contextId: id, commandId: 'two', revision: attached.revision, outcome: 'sent' }
          ]
        }
      })
      expect(after).not.toHaveProperty('value.links.0.attached')
    } finally {
      release.resolve()
      delayed.mockRestore()
      await store.close()
    }
  })
})
