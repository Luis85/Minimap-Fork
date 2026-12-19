// Explizite Neuzuordnung einer Seite an eine andere Session (Q36, architektur.md Speicher und Konflikte):
// Der neue Besitzer sieht nur Ereignisse ab der Übergabe. Was dem alten Besitzer noch nicht zugestellt ist,
// geht nur mit ausdrücklicher Mitnahme über, nie stillschweigend.
import { describe, expect, it } from 'vitest'
import { readStoredInteraction } from '@src/shared/interactions/checkpoint'
import { acknowledge, nextView, readEvents } from '@src/shared/interactions/delivery'
import { handOver } from '@src/shared/interactions/handover'
import { closeInteraction, expireIfDue, type Interaction } from '@src/shared/interactions/interaction'
import { submitResponse } from '@src/shared/interactions/responses'
import { sid } from '../../../fakes/session-id'
import { choiceArgs, eid, ok, opened, T0 } from './interactions.testutil'

const sessionC = sid('session-c')

const answered = (): Interaction =>
  ok(submitResponse(opened(), { eventId: 'e1', version: 1, kind: 'answer', payload: { optionId: 'pilot' } }, T0))
    .interaction

describe('Neuzuordnung', () => {
  it('gibt eine offene Seite ohne Ereignisse an die neue Session, mit neuer Revision', () => {
    const before = opened()
    const after = ok(handOver(before, sessionC, false))
    expect(after.owner).toEqual({ ...before.owner, sessionId: sessionC })
    expect(after.revision).toBe(before.revision + 1)
    expect(after.state).toBe('pending')
    expect(after.handedOverAt).toBe(0)
  })

  it('verlangt eine ausdrückliche Wahl, solange dem alten Besitzer etwas nicht zugestellt ist', () => {
    expect(handOver(answered(), sessionC, false)).toEqual({ reason: 'conflict', path: '/carry' })
  })

  it('zeigt dem neuen Besitzer ohne Mitnahme keine schon zugestellten Ereignisse des alten', () => {
    const delivered = ok(acknowledge(answered(), 1))
    const after = ok(handOver(delivered, sessionC, false))
    expect(after.handedOverAt).toBe(1)
    expect(ok(nextView(after, 0))).toMatchObject({ cursor: 1 })
    expect(ok(nextView(after, 0)).event).toBeUndefined()
    expect(ok(readEvents(after, 0)).events).toEqual([])
  })

  it('übergibt mit ausdrücklicher Mitnahme die unzugestellten Ereignisse mit derselben eventId', () => {
    const after = ok(handOver(answered(), sessionC, true))
    expect(after.handedOverAt).toBe(0)
    expect(ok(nextView(after, 0)).event).toMatchObject({ eventId: 'e1', sequence: 1 })
  })

  it('lehnt eine endgültige Seite und dieselbe Session ab', () => {
    const closed = ok(closeInteraction(opened(), { revision: 1, reason: 'cancelled' }, eid('c1'))).interaction
    expect(handOver(closed, sessionC, true)).toEqual({ reason: 'closed' })
    const expired = expireIfDue(opened({ ...choiceArgs, expiresAt: '2026-12-17T10:00:00Z' }), T0, eid('x1'))
    expect(expired && handOver(expired.interaction, sessionC, true)).toEqual({ reason: 'expired' })
    const before = opened()
    expect(handOver(before, before.owner.sessionId, false)).toEqual({ reason: 'conflict', path: '/sessionId' })
  })

  it('neue Ereignisse nach der Übergabe erhält der neue Besitzer wie gewohnt', () => {
    const after = ok(handOver(opened(), sessionC, false))
    const next = ok(
      submitResponse(after, { eventId: 'e2', version: 1, kind: 'answer', payload: { optionId: 'pilot' } }, T0)
    )
    expect(ok(nextView(next.interaction, 0)).event).toMatchObject({ eventId: 'e2', sequence: 1 })
  })

  it('übersteht das Speichern; eine Übergabe hinter dem letzten Ereignis ist ungültig', () => {
    const after = ok(handOver(ok(acknowledge(answered(), 1)), sessionC, false))
    expect(readStoredInteraction(structuredClone(after))).toEqual(after)
    expect(readStoredInteraction({ ...after, handedOverAt: 2 })).toBeUndefined()
  })
})
