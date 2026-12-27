/**
 * „Noch einmal freigeben“ für einen Ticketlauf des Autopiloten (workflow-board/96, E333), von der Route des Fensters bis zum
 * fortgesetzten Lauf: echter Haupt-Teil der Interaktionsseiten mit seinem Buch der Fragen, echter Koordinator und Speicher der
 * Läufe; nur die Session-Steuerung ist ein Ersatz.
 */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import { interactions } from '@src/shared/contract/interactions'
import type { FrameItem } from '@src/shared/interactions/frame'
import { fakePage } from '@tests/fakes/connection'
import { requestOf, first, second, setup } from '../agent-inbox/autopilot-decisions.testutil'
import { connectedRun, idOf, setUp } from '../ipc/plugins/interactions/main-part.testutil'

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

const project = absolutePath('/projekt')
const page = fakePage(1)
const DEADLINE = 600_000
const options = [
  { id: 'yes', label: 'Ja' },
  { id: 'no', label: 'Nein' }
]

/** Der erste Lauf nutzte die Antwort des Menschen, der zweite wartet; die Umgebung folgt ihren Läufen im Takt. */
async function answeredOnce() {
  const app = setUp()
  const expiresAt = new Date(Date.now() + DEADLINE).toISOString()
  const asked = { requestKey: 'k1', content: { type: 'choice', question: 'Freigeben?', options }, expiresAt }
  const interactionId = idOf(await connectedRun(app, asked).ask())
  const world = setup(() => app.contributions.workflowDecisions(), Date.now)
  const runs = () => world.store.list(project)
  const phase = async (id: typeof first) => (await runs()).find((run) => run.sessionId === id)?.phase
  const ticks = () => vi.advanceTimersByTimeAsync(9_000)
  const item = async () =>
    (await app.route.call(interactions.items, undefined, page)).find((one) => one.interactionId === interactionId)!
  let service = world.make()
  let following = service.follow(project)
  const start = async (sessionId: typeof first, startedAt: number) => {
    // Wie die blockierende Frage eines Ticketlaufs: jede gesendete Antwort gibt frei (Q94).
    const request = { ...requestOf(sessionId, interactionId), cwd: project, release: { anyAnswer: true } as const }
    await service.wait(project, { ...request, startedAt })
    world.free(sessionId)
    await ticks()
    expect(await phase(sessionId)).toBe('waiting')
  }
  const target = { interactionId, version: 1 }
  await start(first, 1000)
  await app.route.call(interactions.open, { interactionId }, page)
  await app.route.call(interactions.select, { ...target, optionId: 'yes' }, page)
  const answer = { ...target, action: 'send', eventId: 'antwort-1', optionId: 'yes' } as const
  expect(await app.route.call(interactions.send, answer, page)).not.toHaveProperty('reason')
  await ticks()
  expect(await phase(first)).toBe('resumed')
  await start(second, 2000)
  const again = (): Promise<FrameItem | { reason: string }> =>
    app.route.call(interactions.releaseAgain, { ...target, eventId: 'antwort-2', supersedes: 'antwort-1' }, page)
  const restart = () => {
    following.dispose()
    service = world.make()
    following = service.follow(project)
  }
  return { world, runs, phase, ticks, item, again, restart }
}

it.each([false, true])(
  'ein Klick setzt den wartenden Lauf fort, genau einmal; Neustart davor: %s',
  async (restarted) => {
    const { world, runs, phase, ticks, item, again, restart } = await answeredOnce()
    if (restarted) restart()
    await ticks()
    expect(await item()).toMatchObject({ state: 'answered', releaseAgain: 'antwort-1' })
    expect(world.sessions.resume).toHaveBeenCalledOnce()
    expect(await again()).not.toHaveProperty('reason')
    await ticks()
    expect(await phase(second)).toBe('resumed')
    expect((await runs()).map((run) => run.released?.eventId)).toEqual(['antwort-1', 'antwort-2'])
    expect(world.sessions.resume).toHaveBeenCalledTimes(2)
    expect(await item()).not.toHaveProperty('releaseAgain')
  }
)

it('nach der Frist gibt es den Weg nicht mehr, und der Lauf ist mit der Frist als Grund abgelehnt', async () => {
  const { world, runs, ticks, item, again } = await answeredOnce()
  await vi.advanceTimersByTimeAsync(DEADLINE)
  expect(await item()).not.toHaveProperty('releaseAgain')
  expect(await again()).toMatchObject({ reason: 'expired' })
  await ticks()
  expect((await runs())[1]).toMatchObject({ phase: 'refused', refused: 'expired' })
  expect((await runs())[0]).toMatchObject({ phase: 'resumed' })
  expect(world.sessions.resume).toHaveBeenCalledOnce()
})

it('gibt der Mensch vor der Frist frei und wird die Session erst danach frei, geht der Lauf weiter (E357)', async () => {
  const { world, phase, runs, ticks, again } = await answeredOnce()
  expect(await again()).not.toHaveProperty('reason')
  // Der Nutzer weckte die Session inzwischen; ihr Zug endet erst nach der Frist.
  world.state(second, { state: 'busy' })
  await ticks()
  await vi.advanceTimersByTimeAsync(DEADLINE)
  expect(await phase(second)).toBe('active')
  world.free(second)
  await ticks()
  expect((await runs())[1]).toMatchObject({ phase: 'resumed', released: { eventId: 'antwort-2' } })
  expect(world.sessions.resume).toHaveBeenCalledTimes(2)
})
