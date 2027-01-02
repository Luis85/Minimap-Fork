/**
 * Aufbewahrung nach Wahl (remote-control/256) als Teil der Konformität des Interaktionsspeichers, neben `./conformance.ts`,
 * mit gestellter Uhr.
 */
import { describe, expect, it } from 'vitest'
import { EMPTY_VIEW } from '@src/shared/interactions/checkpoint'
import type { Interaction } from '@src/shared/interactions/interaction'
import { answered, ENV, iid, opened, T0, type StoreHarness } from './conformance'

const DAY = 24 * 60 * 60_000
/** Ein offener Bericht: Niemand antwortet darauf. */
const report = (id: string): Interaction => ({ ...opened(id), mode: 'informational' })
const put = (harness: StoreHarness, interaction: Interaction, environment = ENV) =>
  expect(harness.store.save(environment, { interaction, view: EMPTY_VIEW, base: 0 })).toHaveProperty('savedAt')

/** `i1` als beantwortete Frage, deren Antwort noch zugestellt werden muss. */
function putAnswered(harness: StoreHarness): void {
  put(harness, opened('i1'))
  const { interaction, event } = answered(opened('i1'))
  const write = { interaction, event, view: EMPTY_VIEW, base: opened('i1').revision, recipient: 'claude:session-a' }
  expect(harness.store.commit(ENV, write)).toHaveProperty('job')
}

export function retentionCases(make: () => StoreHarness): void {
  describe('Aufbewahrung nach Wahl (remote-control/256)', () => {
    it.each([
      ['30-days', 30],
      ['90-days', 90],
      ['1-year', 365]
    ] as const)('%s: ein offener Bericht fällt danach weg, auch solange es seine Session gibt', (choice, days) => {
      const harness = make()
      harness.keepSession(true)
      harness.keepFor(choice)
      put(harness, report('i1'))
      harness.advance(days * DAY)
      expect(harness.store.tidy()).toBeUndefined()
      expect(harness.restart().latest(ENV, iid('i1'))).toMatchObject({ interaction: { id: 'i1' } })
      harness.advance(1)
      expect(harness.store.tidy()).toBeUndefined()
      expect(harness.removed).toEqual(['i1'])
      // Der Verlauf kann sie noch nennen, ohne Titel und Inhalt.
      expect(harness.restart().load(ENV)).toEqual({
        ...{ interactions: [], pending: [], losses: [] },
        gone: [{ id: 'i1', sessionId: opened().owner.sessionId, purpose: 'decision', savedAt: [T0] }]
      })
      // Mit der Session geht auch der Rest.
      harness.keepSession(false)
      expect(harness.restart().load(ENV)).toMatchObject({ gone: [] })
    })

    it('eine wartende Frage und eine nicht zugestellte Antwort bleiben mit jeder Frist', () => {
      const harness = make()
      harness.keepFor('30-days')
      putAnswered(harness)
      put(harness, opened('i2'))
      put(harness, { ...opened('i3'), mode: 'non-blocking' })
      harness.advance(1000 * DAY)
      expect(harness.store.countOutlived('30-days')).toBe(0)
      harness.store.tidy()
      expect(harness.removed).toEqual([])
      expect(harness.restart().load(ENV)).toMatchObject({ interactions: { length: 3 } })
      // Zugestellt zählt die Frist ab da.
      harness.store.acknowledge(ENV, iid('i1'), 1)
      harness.advance(30 * DAY)
      harness.store.tidy()
      expect(harness.removed).toEqual([])
      harness.advance(1)
      harness.store.tidy()
      expect(harness.removed).toEqual(['i1'])
    })

    it('mit der Vorgabe bleibt ein offener Bericht, bis jemand seinen Chat löscht, danach höchstens 30 Tage', () => {
      const harness = make()
      put(harness, report('i1'))
      harness.advance(1000 * DAY)
      harness.store.tidy()
      expect(harness.removed).toEqual([])
      put(harness, report('i2'))
      harness.deleteSession()
      harness.advance(30 * DAY)
      harness.store.tidy()
      expect(harness.removed).toEqual(['i1'])
      harness.advance(1)
      harness.store.tidy()
      expect(harness.removed).toEqual(['i1', 'i2'])
    })

    it('mit nicht lesbarer Wahl fällt nichts weg, auch nichts aus einer gelöschten Session', () => {
      const harness = make()
      harness.keepFor(undefined)
      putAnswered(harness)
      harness.store.acknowledge(ENV, iid('i1'), 1)
      put(harness, report('i2'))
      harness.advance(1000 * DAY)
      harness.store.tidy()
      put(harness, report('i3'))
      expect(harness.removed).toEqual([])
      expect(harness.restart().load(ENV)).toMatchObject({ interactions: { length: 3 } })
    })

    it('zählt über alle Umgebungen, was eine kürzere Wahl sofort entfernte, und entfernt dabei nichts', () => {
      const harness = make()
      harness.keepSession(true)
      put(harness, report('i1'))
      put(harness, report('i2'), '/projekte/beta')
      harness.advance(60 * DAY)
      put(harness, report('i3'))
      expect(harness.store.countOutlived('30-days')).toBe(2)
      expect(harness.store.countOutlived('90-days')).toBe(0)
      expect(harness.restart().load(ENV)).toMatchObject({ interactions: { length: 2 } })
      harness.keepFor('30-days')
      harness.store.tidy()
      expect([...harness.removed].sort()).toEqual(['i1', 'i2'])
    })

    it('scheitert das Schreiben, bleibt alles, und nichts gilt als entfernt', () => {
      const harness = make()
      harness.keepSession(true)
      put(harness, report('i1'))
      harness.advance(31 * DAY)
      harness.failWrites(true)
      harness.keepFor('30-days')
      expect(harness.store.tidy()).toEqual({ reason: 'unavailable' })
      expect(harness.removed).toEqual([])
      harness.failWrites(false)
      harness.keepFor('session')
      expect(harness.restart().latest(ENV, iid('i1'))).toMatchObject({ interaction: { id: 'i1' } })
    })
  })
}
