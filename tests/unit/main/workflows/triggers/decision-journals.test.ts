// Journale von vor workflow-board/94 nennen nicht, welche Antwort einer Entscheidung ein Lauf genutzt hat: Unklar heißt
// genutzt, außer die Antwort kam sicher danach.
import { describe, expect, it, vi } from 'vitest'
import { ok, setup } from './decision-runs.testutil'

describe('Journale von vor workflow-board/94 nennen die genutzte Antwort nicht', () => {
  /** Zwei Läufe warteten schon; der erste nutzte die Antwort, das alte Journal sagt nicht welche. */
  async function old() {
    const world = setup()
    const [first, second] = [await world.start(), await world.start()]
    for (const runId of [first, second]) await world.waits(runId)
    world.decisions.answer('yes')
    world.passUnnamed(first)
    return { ...world, first, second }
  }

  it('unklar heißt genutzt: Der wartende Lauf fragt neu und geht mit der nächsten Antwort weiter', async () => {
    const { decisions, ran, second, status, step, ticks } = await old()
    await ticks()
    expect(step(second)).toMatchObject({ status: 'waiting', questionId: expect.stringContaining('"spent":"e1"') })
    expect(ran).toEqual([])
    decisions.correct('yes')
    await ticks()
    expect(status(second)).toBe('completed')
    expect(ran.map(({ runId }) => runId)).toEqual([second])
  })

  it('auch ein neuer Lauf nimmt sie nicht, aber die nächste', async () => {
    const { decisions, ran, second, start, waits, ticks, step, completed } = await old()
    const third = await start()
    await waits(third)
    expect(step(third)?.questionId).toContain('"spent":"e1"')
    await ticks()
    expect(ran).toEqual([])
    decisions.correct('yes')
    await ticks()
    // Der ältere wartende Lauf ist zuerst dran, die übernächste gilt dem dritten.
    expect(step(third)?.status).toBe('waiting')
    decisions.correct('yes')
    await ticks()
    await completed(third)
    expect(ran.map(({ runId }) => runId)).toEqual([second, third])
  })

  it('eine Antwort, die den Schritt belegt nicht freigab, bleibt für einen anderen Lauf offen', async () => {
    const { decisions, monitor, start, waits, step, ticks, completed } = setup()
    const first = await start()
    await waits(first)
    decisions.answer('no')
    await monitor.tick()
    await vi.waitFor(() => expect(step(first)?.status).toBe('rejected'))
    const second = await start()
    await waits(second)
    decisions.correct('yes')
    await ticks()
    await completed(second)
  })

  it.each([
    ['die Fortsetzung verweigert war', 'blocked'],
    ['sie ungewiss blieb und dann als gescheitert gemeldet wurde', 'unknown']
  ])('auch wenn %s, bleibt die Antwort für einen anderen Lauf offen', async (_, how) => {
    const { decisions, journal, start, waits, step, last, crashAfterAnswer, ticks, completed } = setup()
    const first = await start()
    await waits(first)
    crashAfterAnswer(first, undefined, 'refused')
    const { revision, invocationId } = step(first)!
    const address = { runId: first, revision, invocationId }
    const sequence = () => last(first)!.sequence
    if (how === 'blocked') ok(journal.hold(first, sequence(), invocationId, 'denied'))
    else {
      ok(journal.apply({ ...address, kind: 'unknown' }, sequence()))
      ok(journal.apply({ ...address, kind: 'reconcile', outcome: 'failed' }, sequence()))
    }
    decisions.answer('yes')
    const second = await start()
    await waits(second)
    expect(step(second)?.questionId).not.toContain('spent')
    await ticks()
    await completed(second)
  })

  it('stürzte die App nach der Antwort ab, behält der Lauf sie, wenn kein anderer sie genutzt haben kann', async () => {
    const { open, decisions, start, waits, crashAfterAnswer, completed, ticks, usedBy } = setup()
    const runId = await start()
    await waits(runId)
    decisions.answer('yes')
    crashAfterAnswer(runId)
    await ticks(open())
    await completed(runId)
    expect(usedBy(runId)).toEqual(['e1'])
  })

  describe('Ist bekannt, wann die Antwort gespeichert wurde, entwertet ein älteres Journal keine neuere', () => {
    const timed = () => setup(undefined, true)

    it('ein neuer Lauf nimmt die Antwort, die nach der ungenannten Freigabe kam', async () => {
      const { decisions, ran, start, waits, step, tick, ticks, passUnnamed, completed } = timed()
      const first = await start()
      await waits(first)
      decisions.answer('yes')
      passUnnamed(first)
      tick()
      decisions.correct('yes')
      const second = await start()
      await waits(second)
      expect(step(second)?.questionId).not.toContain('spent')
      await ticks()
      await completed(second)
      expect(ran.map(({ runId }) => runId)).toEqual([second])
    })

    it('ein schon wartender ebenso, ohne eine Antwort mehr zu brauchen', async () => {
      const { decisions, ran, start, waits, tick, ticks, passUnnamed, completed, usedBy } = timed()
      const [first, second] = [await start(), await start()]
      for (const runId of [first, second]) await waits(runId)
      decisions.answer('yes')
      passUnnamed(first)
      tick()
      decisions.correct('yes')
      await ticks()
      await completed(second)
      expect(ran.map(({ runId }) => runId)).toEqual([second])
      expect(new Set(usedBy(second))).toEqual(new Set(['e2']))
    })

    it('zur selben Zeit oder davor gespeichert ist nicht sicher neuer: Sie gilt weiter als genutzt', async () => {
      const { decisions, ran, start, waits, step, ticks, passUnnamed } = timed()
      const first = await start()
      await waits(first)
      decisions.answer('yes')
      passUnnamed(first)
      const second = await start()
      await waits(second)
      expect(step(second)?.questionId).toContain('"spent":"e1"')
      await ticks()
      expect(ran).toEqual([])
    })
  })
})
