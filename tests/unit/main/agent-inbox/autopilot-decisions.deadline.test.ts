// Nach der Frist einer Frage wartet kein Ticketlauf des Autopiloten mehr, und eine Freigabe von davor gilt nur noch für den
// Lauf, der sie genutzt hat (E333, E334, workflow-board/96). Den Weg vom Fenster prüft
// tests/unit/main/app/autopilot-release-again.test.ts.
import { describe, expect, it, vi } from 'vitest'
import { decisionRun, first, requestOf, root, second, setup, untilWaiting } from './autopilot-decisions.testutil'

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

  it('eine Freigabe von vor der Frist, die der Lauf bis dahin nicht nutzte, setzt ihn nicht fort', async () => {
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
