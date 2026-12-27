// Welche Antwort einer Entscheidung ein Lauf genutzt hat, steht im Laufjournal, bevor der Schritt dahinter läuft: Von
// mehreren Läufen nutzt sie genau einer (E322, workflow-board/94). Die Wege abzweigen, neu starten und neuer Start je
// Aufrufer prüft tests/unit/main/app/workflow-release-once.test.ts, ältere Journale ./decision-journals.test.ts.
import { describe, expect, it, vi } from 'vitest'
import type { WorkflowNode } from '@src/shared/workflows/model'
import { box, chain, gate, human, next, ok, setup, wait } from './decision-runs.testutil'

describe('Eine Freigabe gilt nur für einen Lauf', () => {
  it('von zwei wartenden Läufen nutzt eine Antwort genau einer, auch über zwei Fenster zugleich', async () => {
    const { monitor, open, decisions, ran, start, waits, ticks, runs, status, step } = setup()
    const both = [await start(), await start()]
    for (const runId of both) await waits(runId)
    const second = open()
    decisions.answer('yes')
    await Promise.all([monitor.tick(), second.tick()])
    await ticks()
    await ticks(second)
    expect(ran).toHaveLength(1)
    const winner = ran[0]!.runId
    const other = both.find((runId) => runId !== winner)!
    expect(status(winner)).toBe('completed')
    expect(step(other)).toMatchObject({ status: 'waiting', questionId: expect.stringContaining('"spent":"e1"') })
    expect(runs().flatMap(({ checkpoints }) => checkpoints.filter(({ usedAnswer }) => usedAnswer))).toHaveLength(1)
    // Eine neue Antwort gibt den anderen frei.
    decisions.correct('yes')
    await ticks()
    expect(ran.map(({ runId }) => runId)).toEqual([winner, other])
    expect(status(other)).toBe('completed')
  })

  it.each([
    ['die Fortsetzung verweigert wird', 'denied'],
    ['der Lauf vor der Fortsetzung stoppt', 'stop']
  ])('eine Ablehnung nutzt keine Antwort, auch wenn %s: Die Korrektur gibt den nächsten Lauf frei', async (_, how) => {
    const { monitor, decisions, ran, trust, runs, start, waits, last, step, ticks, completed } = setup()
    const first = await start()
    await waits(first)
    if (how === 'denied') trust.allowed = false
    decisions.answer('no')
    await monitor.tick()
    if (how === 'stop') ok(await monitor.control({ kind: 'stop', runId: first, sequence: last(first)!.sequence }))
    await vi.waitFor(() => expect(last(first)?.kind).toBe(how === 'stop' ? 'stop' : 'blocked'))
    const kinds = runs()[0]!.checkpoints.map(({ kind }) => kind)
    expect(kinds).toContain('answer')
    expect(kinds).not.toContain('reject')
    trust.allowed = true
    decisions.correct('yes')
    const second = await start()
    await waits(second)
    expect(step(second)?.questionId).not.toContain('spent')
    await ticks()
    await completed(second)
    expect(ran.map(({ runId }) => runId)).toEqual([second])
  })

  it('das Journal nimmt dieselbe Antwort von einem zweiten Lauf nicht an, auch wenn beide sie zugleich lasen', async () => {
    const { journal, start, waits, step, last } = setup()
    const both = [await start(), await start()]
    for (const runId of both) await waits(runId)
    const results = both.map((runId) => {
      const { revision, invocationId, questionId = '' } = step(runId)!
      const answer = { kind: 'answer', runId, revision, invocationId, questionId, answer: 'released' } as const
      const usedAnswer = { interactionId: 'release-1', eventId: 'e1' }
      return journal.apply({ ...answer, usedAnswer }, last(runId)!.sequence)
    })
    expect(results[0]).toHaveProperty('run')
    expect(results[1]).toEqual({ reason: 'conflict' })
    expect(step(both[1]!)?.status).toBe('waiting')
  })

  it('die genutzte Antwort steht im Journal, bevor der Schritt dahinter läuft', async () => {
    const { decisions, ran, start, waits, ticks } = setup()
    const runId = await start()
    await waits(runId)
    decisions.answer('yes')
    await ticks()
    expect(ran).toEqual([{ runId, used: ['e1'] }])
  })

  it('derselbe Lauf behält seine Antwort nach einem Neustart vor dem Schritt dahinter, ein anderer bekommt sie nicht', async () => {
    const { open, decisions, ran, start, waits, step, crashAfterAnswer, completed, ticks, usedBy } = setup()
    const [mine, other] = [await start(), await start()]
    for (const runId of [mine, other]) await waits(runId)
    decisions.answer('yes')
    crashAfterAnswer(mine, { interactionId: 'release-1', eventId: 'e1' })
    const restarted = open()
    expect(step(mine)?.status).toBe('unknown')
    await ticks(restarted)
    await completed(mine)
    expect(ran.map(({ runId }) => runId)).toEqual([mine])
    expect(new Set(usedBy(mine))).toEqual(new Set(['e1']))
    expect(step(other)?.status).toBe('waiting')
  })

  it('ein aufgerufener Lauf und sein Aufrufer sind zwei Läufe: Jeder braucht seine eigene Antwort', async () => {
    const call: WorkflowNode = {
      ...{ ...box, id: 'aufruf', kind: 'call', calledWorkflowId: 'kind', calledVersion: '1' },
      settings: {
        calledFile: 'kind',
        completion: 'result',
        // Der Aufrufer reicht seine Kennung weiter.
        inputs: [{ name: 'id', type: 'string', binding: 'start.id' }]
      }
    }
    const child = chain('kind', [gate, next])
    const { decisions, ran, runs, start, waits, ticks, step } = setup([chain('eltern', [gate, call]), child])
    const parent = await start()
    await waits(parent)
    decisions.answer('yes')
    await ticks()
    const called = () => runs().find((run) => run.definition.id === 'kind')?.runId ?? ''
    await waits(called())
    await ticks()
    expect(step(called())?.status).toBe('waiting')
    expect(ran).toEqual([])
    decisions.correct('yes')
    await ticks()
    await vi.waitFor(() => expect(ran.map(({ runId }) => runId)).toEqual([called()]))
  })

  it('ist das Journal nicht zu lesen, gibt nichts frei', async () => {
    const { open, data, decisions, ran, start, waits, step } = setup()
    const runId = await start()
    await waits(runId)
    decisions.answer('yes')
    // Schon eine Ablage, die nur das Lesen verweigert, genügt.
    let broken = false
    const reading = () => (broken ? ({ reason: 'corrupt' } as const) : data.runs.read())
    const port = decisions.port
    decisions.port = {
      ...port,
      async verdict(...args) {
        broken = true
        return port.verdict(...args)
      }
    }
    await open({ ...data, runs: { ...data.runs, read: reading } }).tick()
    expect(broken).toBe(true)
    expect(step(runId)?.status).toBe('waiting')
    expect(ran).toEqual([])
  })

  it('über mehrere Stufen braucht jeder aufgerufene Lauf seine eigene Antwort, auch der unterste', async () => {
    const call = (id: string): WorkflowNode => ({
      ...{ ...box, id: 'aufruf', kind: 'call', calledWorkflowId: id, calledVersion: '1' },
      settings: {
        ...{ calledFile: id, completion: 'result' },
        inputs: [{ name: 'id', type: 'string', binding: 'start.id' }]
      }
    })
    const definitions = [chain('eltern', [gate, call('kind')]), chain('kind', [gate, call('enkel')])]
    const world = setup([...definitions, chain('enkel', [gate, next])])
    const { decisions, ran, runs, start, waits, ticks, step, status } = world
    const runOf = (id: string) => runs().find((run) => run.definition.id === id)?.runId ?? ''
    const parent = await start()
    await waits(parent)
    decisions.answer('yes')
    for (const [id, spent] of [
      ['kind', 'e1'],
      ['enkel', 'e2']
    ] as const) {
      await ticks()
      await waits(runOf(id))
      await ticks()
      expect(step(runOf(id))).toMatchObject({ status: 'waiting', questionId: expect.stringContaining(`"${spent}"`) })
      expect(ran).toEqual([])
      expect(decisions.awaited()).toEqual([{ interactionId: 'release-1', eventId: spent }])
      decisions.correct('yes')
    }
    await ticks()
    await vi.waitFor(() => expect(status(parent)).toBe('completed'))
    expect(ran.map(({ runId }) => runId)).toEqual([runOf('enkel')])
    const used = ['eltern', 'kind', 'enkel'].map((id) => new Set(world.usedBy(runOf(id))))
    expect(used).toEqual([new Set(['e1']), new Set(['e2']), new Set(['e3'])])
    expect(decisions.awaited()).toEqual([])
  })

  it('auch an eine Fassung gebunden (`wait.version`) zählt eine genutzte Antwort kein zweites Mal', async () => {
    const pinned = human('gate', { completion: 'result', wait: { ...wait, version: 1 } })
    const { decisions, ran, start, waits, ticks, step } = setup([chain('def', [pinned, next])])
    const both = [await start(), await start()]
    for (const runId of both) await waits(runId)
    decisions.answer('yes')
    await ticks()
    const late = await start()
    await waits(late)
    await ticks()
    expect(ran).toHaveLength(1)
    const other = both.find((runId) => runId !== ran[0]!.runId)!
    for (const runId of [other, late])
      expect(step(runId)).toMatchObject({ status: 'waiting', questionId: expect.stringContaining('"spent":"e1"') })
    decisions.correct('yes')
    await ticks()
    expect(ran).toHaveLength(2)
  })

  it('meldet, worauf Läufe warten, erst wenn einer wartet, und räumt es auf, wenn er stoppt oder pausiert', async () => {
    const { monitor, decisions, start, waits, ticks, last } = setup()
    const awaited = vi.spyOn(decisions.port, 'awaited')
    const both = [await start(), await start()]
    for (const runId of both) await waits(runId)
    await ticks()
    // Noch nie beantwortet: Dann antwortet der Mensch wie immer.
    expect(awaited).not.toHaveBeenCalled()
    decisions.answer('yes')
    await ticks()
    expect(decisions.awaited()).toEqual([{ interactionId: 'release-1', eventId: 'e1' }])
    const other = both.find((runId) => last(runId)?.state.status !== 'completed')!
    ok(await monitor.control({ kind: 'pause', runId: other, sequence: last(other)!.sequence }))
    expect(decisions.awaited()).toEqual([])
    ok(await monitor.control({ kind: 'resume', runId: other, sequence: last(other)!.sequence }))
    expect(decisions.awaited()).toHaveLength(1)
    ok(await monitor.control({ kind: 'stop', runId: other, sequence: last(other)!.sequence }))
    expect(decisions.awaited()).toEqual([])
  })
})
