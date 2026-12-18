import { describe, expect, it } from 'vitest'
import { seriesRemainder, settleInSeries, stillRunning } from '@src/renderer/src/workflow/series-flow'

// Prüfserie und Einzelentscheidung (M15, Ticket 77; D52).

const a = '.scratch/git/issues/84-leiste.md'
const b = '.scratch/rahmen/issues/84-fokus.md'
const review = (path: string) => ({ kind: 'review', path })

describe('settleInSeries', () => {
  it('springt nur im laufenden Serienablauf zum nächsten Ticket', () => {
    const receipt = { session: 'none', handedOff: true } as const
    expect(settleInSeries({ head: true, running: true, viewing: true, receipt })).toEqual({ kind: 'advance' })
    expect(settleInSeries({ head: true, running: false, viewing: true, receipt })).toEqual({
      kind: 'drop',
      leave: true
    })
  })

  it('nimmt ein einzeln entschiedenes Ticket aus der Serie und kehrt nur von dessen Seite zurück', () => {
    const receipt = { session: 'started', handedOff: true } as const
    expect(settleInSeries({ head: false, running: true, viewing: false, receipt })).toEqual({
      kind: 'drop',
      leave: false
    })
    expect(settleInSeries({ head: false, running: false, viewing: true, receipt })).toEqual({
      kind: 'drop',
      leave: true
    })
  })

  it('bleibt auf der Seite, solange die Quittung etwas verlangt', () => {
    const stays = (receipt: { session: 'none' | 'failed' | 'statusFailed'; handedOff: boolean; quick?: boolean }) =>
      settleInSeries({ head: false, running: false, viewing: true, receipt })
    for (const session of ['failed', 'statusFailed'] as const)
      expect(stays({ session, handedOff: true })).toEqual({ kind: 'drop', leave: false })
    expect(stays({ session: 'none', handedOff: false })).toEqual({ kind: 'drop', leave: false })
    expect(stays({ session: 'none', handedOff: true, quick: true })).toEqual({ kind: 'drop', leave: false })
  })

  it('verlässt die Seite nicht, wenn das Ticket ohne eigene Entscheidung aus der Prüfliste fällt', () => {
    expect(settleInSeries({ head: false, running: false, viewing: true })).toEqual({ kind: 'drop', leave: false })
  })
})

describe('seriesRemainder', () => {
  it('lässt nach der letzten Einzelentscheidung keine leere fortsetzbare Serie zurück', () => {
    expect(seriesRemainder(1, 0)).toBe('series')
    expect(seriesRemainder(0, 2)).toBe('result')
    expect(seriesRemainder(0, 0)).toBe('none')
  })
})

describe('stillRunning', () => {
  it('läuft nur auf der Prüfseite des vorderen Tickets weiter', () => {
    expect(stillRunning(true, a, review(a))).toBe(true)
    expect(stillRunning(true, a, review(b))).toBe(false)
    expect(stillRunning(true, a, { kind: 'features' })).toBe(false)
    expect(stillRunning(true, undefined, review(a))).toBe(false)
  })

  it('setzt eine angehaltene Serie beim Einzelaufruf ihres Tickets nicht fort', () => {
    expect(stillRunning(false, a, review(a))).toBe(false)
  })
})
