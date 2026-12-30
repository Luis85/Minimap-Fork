/** Wiederholte native Aufträge bei belegter oder gewechselter Projektbindung. */
import { describe, expect, it, vi } from 'vitest'
import type { WorkContextStore } from '@src/main/ports/work-context-store'
import { MAX_ATTACHMENTS } from '@src/main/work-contexts/sessions'
import { native, type NativeDraft } from '@src/shared/contract/native'
import { BASE_ATTACHMENT } from '@src/shared/work-contexts/base-context'
import { CONTINUATION_ATTACHMENT } from '@src/shared/work-contexts/continuations'
import { sourceAttachment } from '@src/shared/work-contexts/sources'
import { goal, prepareAttachment, setup, usedWithoutHistory } from './native-context-world'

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
