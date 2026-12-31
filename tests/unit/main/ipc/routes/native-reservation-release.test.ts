/** Rücknahme des Grundkontexts nach einem fehlgeschlagenen Start vor der Übergabe an den Anbieter. */
import { describe, expect, it, vi } from 'vitest'
import { workContextDatabase } from '@src/main/adapters/sqlite/work-context-worker'
import { workContextClient } from '@src/main/ports/work-context-store'
import { unchanged } from '@src/main/work-contexts/sessions'
import { native } from '@src/shared/contract/native'
import { BASE_ATTACHMENT } from '@src/shared/work-contexts/base-context'
import { profileFolder } from '@tests/support/profile-folder'
import { goal, setup, setupWithStore } from './native-context-world'

describe('Grundkontext nach einem Speicherfehler vor der Übergabe', () => {
  it.each([
    { scenario: 'bei kurz belegter Abrechnung sofort', busy: true, reopen: false },
    { scenario: 'bei kurz belegter Abrechnung nach erneutem Öffnen', busy: true, reopen: true },
    { scenario: 'bei freier Abrechnung nach erneutem Öffnen', busy: false, reopen: true }
  ])('behält den Anhang $scenario für den nächsten Auftrag', async ({ busy, reopen }) => {
    const execute = workContextDatabase(profileFolder().file('work-contexts.sqlite'))
    const store = workContextClient(async (request) => execute(structuredClone(request)))
    try {
      const { a, call, provider, projectId, draft, saving } = await setupWithStore(store)
      const { sessionId: session, commandId, workContext } = draft
      const { id: contextId, ...attached } = workContext
      const start = vi.spyOn(provider, 'start')
      const settle = vi.spyOn(store, 'settleContext')
      if (busy) settle.mockResolvedValueOnce({ reason: 'busy' })

      saving.broken = true
      expect.soft(await call(native.start, draft, a)).toStrictEqual({ reason: 'storage' })
      expect.soft(start).not.toHaveBeenCalled()
      expect.soft(settle).toHaveBeenNthCalledWith(1, projectId, contextId, session, commandId, 'refused')
      expect.soft(await call(native.snapshot, session, a)).toMatchObject({ value: { history: [] } })

      if (reopen) {
        // Beim Wiederöffnen zählt jede verbliebene Vormerkung als ungewisse Übergabe.
        expect(execute({ op: 'close' })).toBe(true)
      }
      expect.soft(await store.sessionLinks(projectId)).toMatchObject({
        value: { links: [{ session, contextId, attached }] }
      })
      expect.soft(await store.commandUses(session, commandId)).toStrictEqual({ value: [] })
      expect.soft(await store.access(projectId, contextId)).toMatchObject({ value: { grants: [] } })

      saving.broken = false
      const next = { ...draft, commandId: 'two' }
      expect.soft(await call(native.start, next, a)).toHaveProperty('value')
      expect.soft(start).toHaveBeenCalledOnce()
      expect.soft(start.mock.calls[0]?.[0]).toMatchObject({
        references: [{ kind: 'attachment', name: BASE_ATTACHMENT }],
        contents: [{ index: 0, text: expect.stringContaining(goal.text) }]
      })
      const links = await store.sessionLinks(projectId)
      expect.soft(links).toMatchObject({
        value: {
          links: [{ session, contextId }],
          uses: [{ session, contextId, commandId: next.commandId, revision: attached.revision, outcome: 'sent' }]
        }
      })
      expect.soft(links).not.toHaveProperty('value.links.0.attached')
    } finally {
      await store.close()
    }
  })
})

it('behält den Anhang, wenn ein weiteres Gate den Folgeauftrag ablehnt und die Rücknahme kurz belegt ist', async () => {
  const { a, call, provider, store, projectId, draft } = await setup({
    async prepare(_item, input) {
      return input.commandId === 'two' ? { reason: 'wrong-request' } : unchanged(input)
    }
  })
  const { workContext, ...plain } = draft
  const start = vi.spyOn(provider, 'start')
  expect(await call(native.start, plain, a)).toHaveProperty('value')
  const before = await store.sessionLinks(projectId)
  vi.spyOn(store, 'settleContext').mockResolvedValueOnce({ reason: 'busy' })

  expect(await call(native.start, { ...draft, commandId: 'two' }, a)).toStrictEqual({ reason: 'wrong-request' })
  expect(start).toHaveBeenCalledOnce()
  expect(await store.sessionLinks(projectId)).toStrictEqual(before)
  expect(await store.access(projectId, workContext.id)).toMatchObject({ value: { grants: [] } })

  expect(await call(native.start, { ...draft, commandId: 'three' }, a)).toHaveProperty('value')
  expect(start).toHaveBeenCalledTimes(2)
  expect(start.mock.calls[1]?.[0].references).toEqual([{ kind: 'attachment', name: BASE_ATTACHMENT }])
})

describe('Grundkontext bei anhaltend belegter Abrechnung', () => {
  it('versucht die Rücknahme vor dem Anbieter nur einmal erneut und lässt die Vormerkung gesperrt', async () => {
    const { a, call, provider, store, projectId, draft, saving } = await setup()
    const { sessionId, commandId, workContext } = draft
    const start = vi.spyOn(provider, 'start')
    const settle = vi
      .spyOn(store, 'settleContext')
      .mockResolvedValueOnce({ reason: 'busy' })
      .mockResolvedValueOnce({ reason: 'busy' })

    saving.broken = true
    expect(await call(native.start, draft, a)).toStrictEqual({ reason: 'storage' })
    saving.broken = false
    const release = [projectId, workContext.id, sessionId, commandId, 'refused']
    expect(settle.mock.calls).toEqual([release, release])
    expect(await store.commandUses(sessionId, commandId)).toMatchObject({ value: [{ outcome: 'pending' }] })
    expect(await call(native.start, draft, a)).toStrictEqual({ reason: 'busy' })
    expect(await call(native.start, { ...draft, commandId: 'two' }, a)).toStrictEqual({ reason: 'busy' })
    expect(start).not.toHaveBeenCalled()
  })

  it.each([
    { reason: 'timeout', outcome: 'unclear', expected: 'unclear' },
    { reason: 'permission-required', outcome: 'refused', expected: 'permission-required' }
  ] as const)(
    'wiederholt die Abrechnung nach der Anbieterantwort $reason nicht',
    async ({ reason, outcome, expected }) => {
      const { a, call, provider, store, projectId, draft } = await setup()
      const { sessionId, commandId, workContext } = draft
      const start = vi.spyOn(provider, 'start').mockResolvedValueOnce({ reason })
      const settle = vi.spyOn(store, 'settleContext').mockResolvedValueOnce({ reason: 'busy' })

      expect(await call(native.start, draft, a)).toMatchObject({ reason: expected })
      expect(settle).toHaveBeenCalledExactlyOnceWith(projectId, workContext.id, sessionId, commandId, outcome)
      expect(await store.commandUses(sessionId, commandId)).toMatchObject({ value: [{ outcome: 'pending' }] })
      expect(await call(native.start, draft, a)).toStrictEqual({ reason: 'busy' })
      expect(start).toHaveBeenCalledOnce()
    }
  )
})
