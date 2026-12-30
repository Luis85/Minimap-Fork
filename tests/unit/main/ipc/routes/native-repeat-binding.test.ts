/** Eine vorübergehend belegte Projektbindung darf eine bereits verwendete Auftragskennung nicht freigeben. */
import { describe, expect, it, vi } from 'vitest'
import type { WorkContextStore } from '@src/main/ports/work-context-store'
import { native } from '@src/shared/contract/native'
import { BASE_ATTACHMENT } from '@src/shared/work-contexts/base-context'
import { goal, usedWithoutHistory } from './native-context-world'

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
