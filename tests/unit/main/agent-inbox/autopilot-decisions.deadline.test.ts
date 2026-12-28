// Nach der Frist einer Frage wartet kein Ticketlauf des Autopiloten mehr, und eine Freigabe von davor gilt nur noch für den
// Lauf, der sie genutzt hat oder schon auf sie wartete (E333, E334, E357, workflow-board/96). Den Weg vom Fenster prüft
// tests/unit/main/app/autopilot-release-again.test.ts.
import { describe, expect, it, vi } from 'vitest'
import { RETENTION_MS } from '@src/main/ports/interaction-store'
import {
  bystander,
  decisionRun,
  first,
  requestOf,
  root,
  second,
  setup,
  untilWaiting
} from './autopilot-decisions.testutil'

type World = ReturnType<typeof setup>
const runOf = ({ store }: Pick<World, 'store'>, id: typeof first) =>
  store.all(String(root)).find((run) => run.sessionId === id)!
const refusedByDeadline = { phase: 'refused', refused: 'expired' }

/** Der erste Lauf nutzte `e1`, der zweite meldet sich danach an und wartet auf eine neue Antwort. */
async function oneLeft() {
  const world = setup()
  const service = world.make()
  await service.wait(root, requestOf(first, 'release-1'))
  world.free(first)
  await untilWaiting(service)
  world.book('release-1').answer('yes')
  await service.tick(root)
  expect(world.phase(first)).toBe('resumed')
  await service.wait(root, { ...requestOf(second, 'release-1'), startedAt: 2000 })
  world.free(second)
  await untilWaiting(service, 4)
  expect(world.phase(second)).toBe('waiting')
  return { ...world, service }
}

/** Ein Lauf wartet angehalten auf die offene Frage. */
async function oneWaiting() {
  const world = setup()
  const service = world.make()
  world.store.add(String(root), decisionRun(first, 'release-1'))
  world.free(first)
  await untilWaiting(service)
  return { ...world, service }
}

describe('Nach der Frist wartet kein Ticketlauf mehr auf eine Antwort', () => {
  it.each(['ohne', 'mit'])(
    'verbrauchte ein früherer Lauf die Antwort, ist der spätere abgelehnt, %s Neustart',
    async (how) => {
      const world = await oneLeft()
      await world.service.tick(root)
      expect(world.phase(second)).toBe('waiting')
      world.book('release-1').expire()
      await (how === 'mit' ? world.make() : world.service).tick(root)
      expect(runOf(world, second)).toMatchObject(refusedByDeadline)
      expect(runOf(world, first)).toMatchObject({ phase: 'resumed', released: { eventId: 'e1', version: 1 } })
      expect(world.sessions.resume).toHaveBeenCalledOnce()
      expect(world.book('release-1').awaited()).toEqual([])
    }
  )

  it('sagt ein Lauf einer älteren App nicht, seit wann er wartet, setzt ihn eine ungenutzte Freigabe nicht fort', async () => {
    const world = await oneWaiting()
    world.book('release-1').answer('yes')
    world.book('release-1').expire()
    await world.make().tick(root)
    expect(runOf(world, first)).toMatchObject(refusedByDeadline)
    expect(runOf(world, first).released).toBeUndefined()
    expect(world.sessions.resume).not.toHaveBeenCalled()
  })

  it('auch ein neuer Lauf nach der Frist bekommt sie nicht, mit und ohne Terminal', async () => {
    const world = setup()
    world.book('release-1').answer('yes')
    world.book('release-1').expire()
    const service = world.make()
    await service.wait(root, requestOf(first, 'release-1'))
    await service.wait(root, requestOf(second, 'release-1'))
    world.free(first)
    world.free(second)
    world.attached.add(second)
    await untilWaiting(service, 4)
    expect(runOf(world, first)).toMatchObject(refusedByDeadline)
    expect(runOf(world, second)).toMatchObject(refusedByDeadline)
    expect(world.sessions.takeOver).not.toHaveBeenCalled()
    expect(world.sessions.resume).not.toHaveBeenCalled()
  })

  it('geht die Uhr danach zurück, bleibt der Lauf abgelehnt und die Freigabe verfallen', async () => {
    const world = await oneWaiting()
    world.book('release-1').answer('yes')
    world.book('release-1').expire()
    await world.service.tick(root)
    world.book('release-1').turnBack()
    await world.service.wait(root, { ...requestOf(second, 'release-1'), startedAt: 2000 })
    world.free(second)
    await untilWaiting(world.service, 4)
    expect(runOf(world, first)).toMatchObject(refusedByDeadline)
    expect(runOf(world, second)).toMatchObject(refusedByDeadline)
    expect(world.sessions.resume).not.toHaveBeenCalled()
  })

  it('zwei Fenster zugleich lehnen einmal ab und setzen nichts fort', async () => {
    const world = await oneLeft()
    world.book('release-1').expire()
    await Promise.all([world.make().tick(root), world.make().tick(root)])
    expect(runOf(world, second)).toMatchObject(refusedByDeadline)
    expect(world.sessions.resume).toHaveBeenCalledOnce()
  })

  it('ohne Frist wartet er wie bisher', async () => {
    const world = await oneLeft()
    for (let i = 0; i < 5; i++) await world.make().tick(root)
    expect(world.phase(second)).toBe('waiting')
  })
})

describe('Kam die Freigabe vor der Frist, als der Lauf schon wartete, gilt sie für ihn auch danach (E357)', () => {
  const late = async (id = first, startedAt = 1000) => {
    const world = setup()
    await world.make().wait(root, { ...requestOf(id, 'release-1'), startedAt })
    world.clock.now += 10
    return world
  }
  const answeredInTime = (world: World) => {
    world.book('release-1').answer('yes')
    world.clock.now += 100_000
    world.book('release-1').expire()
  }

  it.each(['ohne', 'mit'])('wird die Session erst nach der Frist frei, geht er weiter, %s Terminal', async (how) => {
    const world = await late()
    if (how === 'mit') world.attached.add(first)
    await world.make().tick(root)
    answeredInTime(world)
    await world.make().tick(root)
    expect(world.phase(first)).toBe('active')
    world.free(first)
    await untilWaiting(world.make(), 4)
    expect(runOf(world, first)).toMatchObject({ phase: 'resumed', released: { eventId: 'e1', version: 1 } })
    expect(world.sessions.resume).toHaveBeenCalledOnce()
  })

  it('auch angehalten und wartend, wenn der Takt zu spät kommt', async () => {
    const world = await late()
    world.free(first)
    await untilWaiting(world.make())
    expect(world.phase(first)).toBe('waiting')
    answeredInTime(world)
    await world.make().tick(root)
    expect(world.phase(first)).toBe('resumed')
  })

  it('für einen Lauf, der erst nach der Antwort wartet, verfällt sie, ob vor oder nach der Frist angemeldet', async () => {
    const world = setup()
    world.book('release-1').answer('yes')
    world.clock.now += 10
    await world.make().wait(root, requestOf(first, 'release-1'))
    world.book('release-1').expire()
    await world.make().wait(root, requestOf(second, 'release-1'))
    world.free(first)
    world.free(second)
    await untilWaiting(world.make(), 4)
    for (const id of [first, second]) expect(runOf(world, id)).toMatchObject(refusedByDeadline)
    expect(world.sessions.resume).not.toHaveBeenCalled()
  })

  it('warteten zwei, geht nur einer weiter, der andere ist mit der Frist abgelehnt', async () => {
    const world = await late()
    await world.make().wait(root, requestOf(second, 'release-1'))
    world.clock.now += 10
    answeredInTime(world)
    world.free(first)
    world.free(second)
    await untilWaiting(world.make(), 4)
    expect(world.phase(first)).toBe('resumed')
    expect(runOf(world, second)).toMatchObject(refusedByDeadline)
    expect(world.sessions.resume).toHaveBeenCalledOnce()
  })
})

describe('Vergaß der Speicher die Frage, endet das Warten mit der gemerkten Frist', () => {
  async function forgotten(phase: 'active' | 'waiting', dueAt?: number) {
    const world = setup()
    const extra = dueAt === undefined ? {} : { dueAt }
    await world.make().wait(root, { ...requestOf(first, 'release-1'), ...extra })
    if (phase === 'waiting') {
      world.free(first)
      await untilWaiting(world.make())
    }
    expect(world.phase(first)).toBe(phase)
    world.book('release-1').forget()
    return world
  }

  it.each(['active', 'waiting'] as const)('%s: davor wartet er, danach ist er abgelehnt', async (phase) => {
    const world = await forgotten(phase, 9_000)
    await world.make().tick(root)
    expect(world.phase(first)).toBe(phase)
    world.clock.now = 9_000
    await world.make().tick(root)
    expect(runOf(world, first)).toMatchObject(refusedByDeadline)
    expect(world.sessions.resume).not.toHaveBeenCalled()
  })

  it.each(['active', 'waiting'] as const)(
    '%s: ohne Frist endet er, wenn sie niemand mehr beantworten kann',
    async (phase) => {
      const world = await forgotten(phase)
      const since = runOf(world, first).waitingSince!
      world.clock.now = since + RETENTION_MS
      await world.make().tick(root)
      expect(world.phase(first)).toBe(phase)
      world.clock.now += 1
      await world.make().tick(root)
      expect(runOf(world, first)).toMatchObject({ phase: 'refused', refused: 'closed' })
    }
  )

  it('hatte der Lauf die Freigabe schon genutzt und wurde geweckt, geht er mit ihr weiter', async () => {
    const world = await forgotten('waiting', 9_000)
    const run = runOf(world, first)
    await world.store.update(root, run, { phase: 'active', released: { eventId: 'e1', version: 1 } })
    world.clock.now = 9_000
    world.free(first)
    await untilWaiting(world.make(), 4)
    expect(world.phase(first)).toBe('resumed')
  })

  it('ist der Speicher nur nicht zu lesen, wartet er weiter', async () => {
    for (const dueAt of [9_000, undefined]) {
      const world = await forgotten('waiting', dueAt)
      world.book('release-1').readable = false
      world.clock.now = 2 * RETENTION_MS
      await world.make().tick(root)
      expect(world.phase(first)).toBe('waiting')
    }
  })
})

describe('Eine Freigabe gilt nur für einen Lauf (E358)', () => {
  async function bothWaiting() {
    const world = setup()
    const service = world.make()
    for (const id of [first, second]) {
      await service.wait(root, requestOf(id, 'release-1'))
      world.free(id)
    }
    await untilWaiting(service, 4)
    expect([world.phase(first), world.phase(second)]).toEqual(['waiting', 'waiting'])
    world.clock.now += 10
    world.book('release-1').answer('yes')
    return world
  }

  it('warten zwei, geht einer weiter; der andere wartet auf eine eigene und lässt sich am Fenster freigeben', async () => {
    const world = await bothWaiting()
    for (let i = 0; i < 3; i++) await world.make().tick(root)
    expect([world.phase(first), world.phase(second)]).toEqual(['resumed', 'waiting'])
    expect(world.sessions.resume).toHaveBeenCalledOnce()
    expect(world.book('release-1').awaited()).toEqual([{ interactionId: 'release-1', eventId: 'e1' }])
    world.book('release-1').correct('yes')
    await world.make().tick(root)
    expect(runOf(world, second)).toMatchObject({ phase: 'resumed', released: { eventId: 'e2' } })
  })

  it('auch mit zwei Fenstern zugleich', async () => {
    const world = await bothWaiting()
    await Promise.all([world.make().tick(root), world.make().tick(root)])
    await world.make().tick(root)
    expect([world.phase(first), world.phase(second)].sort()).toEqual(['resumed', 'waiting'])
    expect(world.sessions.resume).toHaveBeenCalledOnce()
  })

  it('auch wenn ein Lauf sie nutzte, ohne dass der andere davon weiß (ältere App)', async () => {
    const world = await bothWaiting()
    const released = { eventId: 'e1', version: 1 }
    world.store.add(String(root), decisionRun(bystander, 'release-1', { phase: 'resumed', released }))
    for (let i = 0; i < 2; i++) await world.make().tick(root)
    expect([world.phase(first), world.phase(second)]).toEqual(['waiting', 'waiting'])
    expect(world.sessions.resume).not.toHaveBeenCalled()
    expect(world.book('release-1').awaited()).toContainEqual({ interactionId: 'release-1', eventId: 'e1' })
  })

  it('bekommt der Agent des anderen dieselbe Antwort selbst, endet sein Lauf als zugestellt', async () => {
    const world = setup()
    const service = world.make()
    for (const id of [first, second]) await service.wait(root, requestOf(id, 'release-1'))
    world.free(first)
    await untilWaiting(service, 3)
    world.clock.now += 10
    world.book('release-1').answer('yes')
    await service.tick(root)
    expect([world.phase(first), world.phase(second)]).toEqual(['resumed', 'active'])
    await service.answered(root, second, 'release-1')
    expect(runOf(world, second)).toMatchObject({ phase: 'delivered', released: { eventId: 'e1' } })
  })

  it('eine neue Antwort für einen anderen stört einen Lauf nicht, der gerade fortsetzt', async () => {
    const world = await bothWaiting()
    let started = () => {}
    vi.mocked(world.sessions.resume).mockImplementationOnce(
      () => new Promise((resolve) => (started = () => resolve({ value: true })))
    )
    const running = world.make().tick(root)
    await vi.waitFor(() => expect(world.sessions.resume).toHaveBeenCalled())
    world.book('release-1').correct('yes')
    const other = runOf(world, second)
    await world.store.update(root, other, { phase: 'resuming', released: { eventId: 'e2', version: 1 } })
    started()
    await running
    expect(runOf(world, first)).toMatchObject({ phase: 'resumed', released: { eventId: 'e1' } })
  })

  it('eine andere Frage bleibt unberührt', async () => {
    const world = await bothWaiting()
    await world.make().wait(root, requestOf(bystander, 'release-2'))
    await world.make().tick(root)
    expect(runOf(world, bystander).taken).toBeUndefined()
  })
})

describe('Eine genutzte Freigabe gilt für ihren Lauf weiter', () => {
  /** Der Lauf nutzte `e1`, aber sicher startete nichts: Der nächste Takt versucht es wieder. */
  async function usedButNotSent() {
    const world = await oneWaiting()
    vi.mocked(world.sessions.resume).mockResolvedValueOnce({ reason: 'not-sent' })
    world.book('release-1').answer('yes')
    await world.service.tick(root)
    expect(world.phase(first)).toBe('waiting')
    return world
  }

  it('nach der Frist und einem Neustart zwischen Nutzung und Fortsetzung geht er mit ihr weiter', async () => {
    const world = await usedButNotSent()
    world.book('release-1').expire()
    await world.make().tick(root)
    expect(runOf(world, first)).toMatchObject({ phase: 'resumed', released: { eventId: 'e1', version: 1 } })
    expect(world.sessions.resume).toHaveBeenCalledTimes(2)
  })

  it('gab der Mensch vor der Frist noch einmal frei, bleibt der Lauf bei seiner genutzten Freigabe', async () => {
    const world = setup()
    await world.make().wait(root, requestOf(first, 'release-1'))
    world.free(first)
    await untilWaiting(world.make())
    vi.mocked(world.sessions.resume).mockResolvedValueOnce({ reason: 'not-sent' })
    world.clock.now += 10
    world.book('release-1').answer('yes')
    await world.make().tick(root)
    world.book('release-1').correct('yes')
    world.book('release-1').expire()
    await world.make().tick(root)
    expect(runOf(world, first)).toMatchObject({ phase: 'resumed', released: { eventId: 'e1' } })
  })

  it.each([false, true])('die neue Freigabe gehört dem anderen Wartenden, nach der Frist: %s', async (isLate) => {
    const world = setup()
    const service = world.make()
    for (const id of [first, second]) {
      await service.wait(root, requestOf(id, 'release-1'))
      world.free(id)
    }
    await untilWaiting(service, 4)
    vi.mocked(world.sessions.resume).mockResolvedValueOnce({ reason: 'not-sent' })
    world.clock.now += 10
    world.book('release-1').answer('yes')
    await service.tick(root)
    expect(runOf(world, first)).toMatchObject({ phase: 'waiting', released: { eventId: 'e1' } })
    world.clock.now += 10
    world.book('release-1').correct('yes')
    if (isLate) world.book('release-1').expire()
    for (let i = 0; i < 2; i++) await world.make().tick(root)
    expect(runOf(world, first)).toMatchObject({ phase: 'resumed', released: { eventId: 'e1' } })
    expect(runOf(world, second)).toMatchObject({ phase: 'resumed', released: { eventId: 'e2' } })
  })

  it('auch wenn vor der Frist noch eine neue Fassung kam', async () => {
    const world = await usedButNotSent()
    world.book('release-1').revise()
    world.book('release-1').expire()
    await world.make().tick(root)
    expect(world.phase(first)).toBe('resumed')
  })

  it('nimmt der Mensch sie vor der Frist zurück, ist der Lauf abgelehnt', async () => {
    const world = await usedButNotSent()
    world.book('release-1').correct('no')
    world.book('release-1').expire()
    await world.make().tick(root)
    expect(runOf(world, first)).toMatchObject({ phase: 'refused', refused: 'other_choice' })
    expect(runOf(world, first).released).toBeUndefined()
  })

  it('ein Absturz mitten im Fortsetzen bleibt unklar, auch nach der Frist', async () => {
    const world = setup()
    const released = { eventId: 'e1', version: 1 }
    world.store.add(String(root), decisionRun(first, 'release-1', { phase: 'resuming', released }))
    world.book('release-1').answer('yes')
    world.book('release-1').expire()
    for (let i = 0; i < 2; i++) await world.make().tick(root)
    expect(runOf(world, first)).toMatchObject({ phase: 'uncertain', released })
    expect(world.sessions.resume).not.toHaveBeenCalled()
  })
})

describe('Ist der Speicher der Fragen unlesbar, wird weder freigegeben noch abgelehnt', () => {
  it.each([false, true])('mit genutzter Freigabe: %s', async (used) => {
    const world = await oneWaiting()
    if (used) vi.mocked(world.sessions.resume).mockResolvedValueOnce({ reason: 'not-sent' })
    world.book('release-1').answer('yes')
    if (used) await world.service.tick(root)
    world.book('release-1').expire()
    world.book('release-1').readable = false
    for (let i = 0; i < 3; i++) await world.make().tick(root)
    expect(world.phase(first)).toBe('waiting')
    expect(world.sessions.resume).toHaveBeenCalledTimes(used ? 1 : 0)
    world.book('release-1').readable = true
    await world.make().tick(root)
    expect(world.phase(first)).toBe(used ? 'resumed' : 'refused')
  })
})

describe('Der Takt meldet, auf welche neuen Antworten Läufe warten', () => {
  const spent = [{ interactionId: 'release-1', eventId: 'e1' }]

  it('solange ein Lauf mit verbrauchter Freigabe wartet, auch nach einem Neustart; danach nicht mehr', async () => {
    const world = await oneLeft()
    expect(world.book('release-1').awaited()).toEqual(spent)
    await world.make().tick(root)
    expect(world.book('release-1').awaited()).toEqual(spent)
    world.book('release-1').correct('yes')
    await world.service.tick(root)
    expect(world.phase(second)).toBe('resumed')
    expect(world.book('release-1').awaited()).toEqual([])
  })

  it('auch für eine freie Session im Terminal der App, nicht für eine arbeitende', async () => {
    const world = setup()
    world.book('release-1').answer('yes')
    world.store.add(String(root), decisionRun(first, 'release-1', { spent: ['e1'] }))
    world.attached.add(first)
    const service = world.make()
    await service.tick(root)
    expect(world.book('release-1').awaited()).toEqual([])
    world.free(first)
    await service.tick(root)
    expect(world.book('release-1').awaited()).toEqual(spent)
    world.state(first, { state: 'busy' })
    await service.tick(root)
    expect(world.book('release-1').awaited()).toEqual([])
  })
})
