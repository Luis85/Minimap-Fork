// Ist die Frist der Frage um, kommt keine neue Antwort mehr: Ein Schritt, der noch auf eine wartet, gilt als abgelehnt, mit
// der Frist als Grund (E332, workflow-board/94). Auch eine Freigabe von davor, die kein Lauf nutzte, gilt dann nicht mehr (E334,
// workflow-board/96). Den Weg vom Fenster prüft tests/unit/main/app/workflow-release-again.test.ts.
import { describe, expect, it, vi } from 'vitest'
import type { FakeDecisions } from '@tests/fakes/workflow-decisions'
import { chain, human, next, ok, setup, wait } from './decision-runs.testutil'

const answer = { interactionId: 'release-1', eventId: 'e1' }

/** Zwei Läufe warten, `yes` gab den ersten frei; der zweite wartet auf eine neue Antwort. */
async function oneLeft(timed = false) {
  const world = setup(undefined, timed)
  const both = [await world.start(), await world.start()]
  for (const runId of both) await world.waits(runId)
  world.decisions.answer('yes')
  await world.ticks()
  const first = world.ran[0]!.runId
  await world.completed(first)
  return { ...world, first, second: both.find((runId) => runId !== first)! }
}

type World = ReturnType<typeof setup>
const checkpoints = ({ runs }: Pick<World, 'runs'>, runId: string) =>
  runs().find((run) => run.runId === runId)!.checkpoints

/** Abgelehnt wie bei einer unbeantworteten Frage, mit der Frist als Grund und ohne genutzte Antwort. */
async function refusedByDeadline(world: Pick<World, 'runs' | 'step' | 'usedBy'>, runId: string) {
  await vi.waitFor(() => expect(world.step(runId)?.status).toBe('rejected'))
  const [said, ended] = checkpoints(world, runId).slice(-2)
  expect(said).toMatchObject({ kind: 'answer', refused: true, expired: true })
  expect(ended).toMatchObject({ kind: 'reject', invocationId: said!.issued[0] })
  expect(world.usedBy(runId)).toEqual([])
}

describe('Nach der Frist der Frage wartet kein Schritt mehr auf eine neue Antwort', () => {
  it('läuft sie ab, während ein Lauf wartet, ist sein Schritt abgelehnt; der Schritt dahinter läuft nicht', async () => {
    const world = await oneLeft()
    const { decisions, ran, first, second, step, status, ticks } = world
    await ticks()
    expect(step(second)?.status).toBe('waiting')
    decisions.expire()
    await ticks()
    await refusedByDeadline(world, second)
    expect(ran.map(({ runId }) => runId)).toEqual([first])
    expect(status(first)).toBe('completed')
    expect(decisions.awaited()).toEqual([])
  })

  it('eine nie beantwortete Frage nennt denselben Grund', async () => {
    const world = setup()
    const runId = await world.start()
    await world.waits(runId)
    world.decisions.expire()
    await world.ticks()
    await refusedByDeadline(world, runId)
  })

  it('eine Ablehnung durch den Menschen nennt die Frist nicht', async () => {
    const world = setup()
    const runId = await world.start()
    await world.waits(runId)
    world.decisions.answer('no')
    world.decisions.expire()
    await world.ticks()
    await vi.waitFor(() => expect(world.step(runId)?.status).toBe('rejected'))
    expect(checkpoints(world, runId).filter(({ expired }) => expired)).toEqual([])
  })

  it('läuft sie ab, während die App zu war, lehnt der erste Takt nach dem Neustart ab', async () => {
    const world = await oneLeft()
    world.decisions.expire()
    expect(world.step(world.second)?.status).toBe('waiting')
    await world.ticks(world.open())
    await refusedByDeadline(world, world.second)
  })

  it('stürzte die App nach der Ablehnung ab, ist der Schritt danach abgelehnt, nicht für immer ungewiss', async () => {
    const world = await oneLeft()
    const { decisions, journal, second, step, last, open, ran } = world
    decisions.expire()
    const { revision, invocationId, questionId = '' } = step(second)!
    const said = { kind: 'answer', runId: second, revision, invocationId, questionId, answer: 'refused' } as const
    ok(journal.apply({ ...said, refused: true, expired: true }, last(second)!.sequence))
    await world.ticks(open())
    expect(last(second)).toMatchObject({ kind: 'reject', state: { status: 'rejected' } })
    expect(checkpoints(world, second).filter(({ expired }) => expired)).toHaveLength(1)
    expect(ran).toHaveLength(1)
  })

  it('eine Korrektur kurz vor der Frist gibt frei, wenn der Lauf sie bis dahin nutzt; danach gilt sie für ihn weiter', async () => {
    const world = await oneLeft()
    const { decisions, ran, first, second, usedBy, completed, ticks } = world
    decisions.correct('yes')
    await world.monitor.tick()
    decisions.expire()
    await ticks(world.open())
    await completed(second)
    expect(ran.map(({ runId }) => runId)).toEqual([first, second])
    expect(new Set(usedBy(second))).toEqual(new Set(['e2']))
  })

  it('kam die Freigabe, als der Schritt schon wartete, gilt sie auch danach, für genau einen Lauf (E357)', async () => {
    const world = setup(undefined, true)
    const both = [await world.start(), await world.start()]
    for (const runId of both) await world.waits(runId)
    world.decisions.answer('yes')
    world.decisions.expire()
    await world.ticks(world.open())
    expect(world.ran).toHaveLength(1)
    const first = world.ran[0]!.runId
    await world.completed(first)
    expect(new Set(world.usedBy(first))).toEqual(new Set(['e1']))
    await refusedByDeadline(
      world,
      both.find((runId) => runId !== first)!
    )
  })

  it('wartet der Schritt erst seit der Antwort, verfällt sie', async () => {
    const world = setup(undefined, true)
    const waiting = await world.start()
    await world.waits(waiting)
    world.decisions.answer('yes')
    world.tick()
    const late = await world.start()
    await world.waits(late)
    world.decisions.expire()
    await world.ticks()
    await world.completed(waiting)
    await refusedByDeadline(world, late)
  })

  it('weiß niemand, wann die Korrektur kam, gibt sie ungenutzt nach der Frist nichts frei', async () => {
    const world = await oneLeft()
    world.decisions.correct('yes')
    world.decisions.expire()
    await world.ticks(world.open())
    await refusedByDeadline(world, world.second)
    expect(world.ran).toHaveLength(1)
  })

  it('ein neuer Lauf nach der Frist bekommt eine ungenutzte Freigabe nicht, auch nicht mit fester ID', async () => {
    const fixed = human('gate', { completion: 'result', wait: { ...wait, interactionId: 'release-1' } })
    for (const node of [undefined, fixed]) {
      const world = setup(node && [chain('def', [node, next])])
      world.decisions.answer('yes')
      world.decisions.expire()
      const runId = await world.start()
      await world.waits(runId)
      await world.ticks()
      await refusedByDeadline(world, runId)
      expect(world.ran).toEqual([])
    }
  })

  it('von zwei wartenden Läufen behält der eine seine genutzte Antwort, der andere ist abgelehnt, mit zwei Fenstern', async () => {
    const world = setup()
    const { decisions, monitor, open, ran, start, waits, ticks, completed } = world
    const both = [await start(), await start()]
    for (const runId of both) await waits(runId)
    decisions.answer('yes')
    const second = open()
    await Promise.all([monitor.tick(), second.tick()])
    decisions.expire()
    await ticks()
    await ticks(second)
    expect(ran).toHaveLength(1)
    await completed(ran[0]!.runId)
    await refusedByDeadline(
      world,
      both.find((runId) => runId !== ran[0]!.runId)!
    )
  })

  it('geht die Uhr danach zurück, gibt die verfallene Antwort weiter nichts frei', async () => {
    const world = setup()
    const { decisions, start, waits, ticks, ran } = world
    decisions.answer('yes')
    decisions.expire()
    const early = await start()
    await waits(early)
    await ticks()
    await refusedByDeadline(world, early)
    decisions.turnBack()
    const late = await start()
    await waits(late)
    await ticks()
    await refusedByDeadline(world, late)
    expect(ran).toEqual([])
  })

  it('warten zwei auf eine neue Antwort, sind nach der Frist beide abgelehnt', async () => {
    const world = await oneLeft()
    const third = await world.start()
    await world.waits(third)
    world.decisions.expire()
    await world.ticks()
    await refusedByDeadline(world, world.second)
    await refusedByDeadline(world, third)
    expect(world.ran).toHaveLength(1)
  })

  it('eine Antwort, die der Lauf schon genutzt hat, bleibt nach der Frist gültig, auch nach einem Neustart', async () => {
    const world = setup()
    const { decisions, ran, start, waits, crashAfterAnswer, step, completed, ticks, open } = world
    const runId = await start()
    await waits(runId)
    decisions.answer('yes')
    crashAfterAnswer(runId, answer)
    decisions.expire()
    const restarted = open()
    expect(step(runId)?.status).toBe('unknown')
    await ticks(restarted)
    await completed(runId)
    expect(ran.map((one) => one.runId)).toEqual([runId])
    expect(checkpoints(world, runId).filter(({ expired }) => expired)).toEqual([])
  })

  it('bei fester ID ist auch die Antwort, die beim Fragen schon galt, kein Grund zu warten', async () => {
    const fixed = human('gate', { completion: 'result', wait: { ...wait, interactionId: 'release-1' } })
    const world = setup([chain('def', [fixed, next])])
    world.decisions.answer('yes')
    const runId = await world.start()
    await world.waits(runId)
    await world.ticks()
    expect(world.step(runId)?.status).toBe('waiting')
    world.decisions.expire()
    await world.ticks()
    await refusedByDeadline(world, runId)
    expect(world.ran).toEqual([])
  })
})

describe('Was ein Lauf vor der Frist genutzt hat, bleibt gültig, auch wenn zur Frage danach noch etwas kam', () => {
  /** An die erste Fassung gebunden (`wait.version`). */
  const pinned = human('gate', { completion: 'result', wait: { ...wait, version: 1 } })
  const later: [string, typeof pinned | undefined, (decisions: FakeDecisions) => void][] = [
    ['eigener Text', undefined, (d) => d.custom('Danke')],
    ['eine neue, unbeantwortete Fassung', undefined, (d) => d.revise()],
    ['eine neue, beantwortete Fassung bei `wait.version`', pinned, (d) => (d.revise(), d.answer('yes'))]
  ]
  const world = (node: typeof pinned | undefined) => setup(node && [chain('def', [node, next])])

  it.each(later)('%s: nach Absturz und Neustart geht der Lauf weiter', async (_name, node, comes) => {
    const { decisions, ran, start, waits, crashAfterAnswer, step, completed, ticks, open, usedBy } = world(node)
    const runId = await start()
    await waits(runId)
    decisions.answer('yes')
    crashAfterAnswer(runId, answer)
    comes(decisions)
    decisions.expire()
    const restarted = open()
    expect(step(runId)?.status).toBe('unknown')
    await ticks(restarted)
    await completed(runId)
    expect(ran.map((one) => one.runId)).toEqual([runId])
    expect(new Set(usedBy(runId))).toEqual(new Set(['e1']))
  })

  it.each(later)('%s: auch zwischen der genutzten Antwort und der Fortsetzung', async (_name, node, comes) => {
    const { decisions, ran, start, waits, completed, ticks, usedBy } = world(node)
    const runId = await start()
    await waits(runId)
    decisions.answer('yes')
    const { port } = decisions
    let came = false
    decisions.port = {
      ...port,
      async verdict(...args) {
        // Steht die Antwort als genutzt im Journal, liest nur noch die Fortsetzung.
        if (!came && usedBy(runId).length > 0) {
          came = true
          comes(decisions)
          decisions.expire()
        }
        return port.verdict(...args)
      }
    }
    await ticks()
    await completed(runId)
    expect(came).toBe(true)
    expect(ran.map((one) => one.runId)).toEqual([runId])
  })

  it('eine Korrektur auf „Nicht freigeben“ von vor der Frist lehnt weiter ab', async () => {
    const { decisions, ran, start, waits, crashAfterAnswer, last, ticks, open } = setup()
    const runId = await start()
    await waits(runId)
    decisions.answer('yes')
    crashAfterAnswer(runId, answer)
    decisions.correct('no')
    decisions.expire()
    await ticks(open())
    expect(last(runId)).toMatchObject({ kind: 'reject', state: { status: 'rejected' } })
    expect(ran).toEqual([])
  })
})

describe('Ist es nicht sicher, wartet der Schritt weiter, statt abgelehnt zu sein', () => {
  it('solange der Speicher der Fragen nicht zu lesen ist; danach lehnt die Frist ab', async () => {
    const world = await oneLeft()
    const { decisions, second, step, ticks } = world
    decisions.correct('yes')
    decisions.expire()
    decisions.readable = false
    await ticks(world.open())
    expect(step(second)?.status).toBe('waiting')
    decisions.readable = true
    await ticks()
    await refusedByDeadline(world, second)
  })

  it('solange das Laufjournal beim Ablehnen nicht zu lesen ist', async () => {
    const world = await oneLeft()
    const { data, decisions, open, second, step } = world
    decisions.expire()
    let broken = false
    const port = decisions.port
    decisions.port = {
      ...port,
      async verdict(...args) {
        broken = true
        return port.verdict(...args)
      }
    }
    const read = () => (broken ? ({ reason: 'corrupt' } as const) : data.runs.read())
    await open({ ...data, runs: { ...data.runs, read } }).tick()
    expect(broken).toBe(true)
    expect(step(second)?.status).toBe('waiting')
    decisions.port = port
    await world.ticks()
    await refusedByDeadline(world, second)
  })
})

describe('Ein ungeklärter Schritt aus einem älteren Journal, das die genutzte Antwort nicht nennt', () => {
  /** `later`: Die Freigabe kam erst nach dem Absturz, der Schritt kann sie nicht genutzt haben. */
  async function crashed(later: boolean) {
    const world = setup(undefined, true)
    const runId = await world.start()
    await world.waits(runId)
    if (!later) world.decisions.answer('yes')
    world.crashAfterAnswer(runId)
    world.tick()
    if (later) world.decisions.answer('yes')
    world.decisions.expire()
    await world.ticks(world.open())
    return { ...world, runId }
  }

  it('behält sie nach der Frist, wenn sie vor seinem Prüfpunkt kam', async () => {
    const { runId, completed, usedBy } = await crashed(false)
    await completed(runId)
    expect(new Set(usedBy(runId))).toEqual(new Set(['e1']))
  })

  it('bekommt eine spätere nach der Frist nicht mehr', async () => {
    const { runId, last, ran } = await crashed(true)
    expect(last(runId)).toMatchObject({ kind: 'reconcile', outcome: 'failed' })
    expect(ran).toEqual([])
  })
})
