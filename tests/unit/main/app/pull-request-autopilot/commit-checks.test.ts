/** Ein Workflow, der genau den Commit eines Pull Requests prüft (checks/05): wann er startet, worauf er wartet. */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { WatchedPull } from '@src/main/ports/pull-request-watch'
import { commitOf, pull } from '@tests/fakes/watched-pulls'
import { setUp } from './harness'

beforeEach(() => void vi.useFakeTimers({ toFake: ['Date'] }))
afterEach(() => void vi.useRealTimers())

const on = {
  event: 'pull-requests.opened',
  also: ['pull-requests.ready-for-review'],
  pullCommit: true,
  where: undefined
}
const world = () => setUp({ on, pulls: [pull(1)] })
type World = Awaited<ReturnType<typeof world>>
const checked = ({ runs }: World) => runs().map((run) => [run.pull?.number, run.pull?.commit?.[0]])
const opened = (number: number, char: string, more: Partial<WatchedPull> = {}) =>
  pull(number, { commit: commitOf(char), ...more })

it('„geöffnet“ prüft den Commit des Ereignisses in einem eigenen Worktree und beansprucht nichts', async () => {
  const context = await world()
  const { read, start, github, sessions } = context
  await read(pull(1), opened(2, 'b'))
  await vi.waitFor(() => expect(start).toHaveBeenCalledOnce())
  expect(checked(context)).toEqual([['2', 'b']])
  expect(start.mock.calls[0]?.[1]).toMatchObject({ cwd: '/projects/demo.worktrees/minimap-neu' })
  expect(github.writes()).toEqual([])
  expect(sessions.rows).toHaveLength(1)
})

it('„bereit“ am selben Commit prüft nicht noch einmal, an einem neueren schon', async () => {
  const context = await world()
  const { read, start, cancel, tick } = context
  await read(pull(1), opened(2, 'b'))
  await vi.waitFor(() => expect(start).toHaveBeenCalledOnce())
  await cancel()
  await read(pull(1), opened(2, 'b', { draft: false }))
  await tick()
  expect(checked(context)).toEqual([['2', 'b']])
  await read(pull(1), opened(2, 'c'))
  await read(pull(1), opened(2, 'c', { draft: false }))
  await tick()
  await vi.waitFor(() =>
    expect(checked(context)).toEqual([
      ['2', 'c'],
      ['2', 'b']
    ])
  )
})

it('es prüft höchstens einer zugleich, der nächste folgt nach dessen Ende', async () => {
  const context = await world()
  const { read, start, cancel, tick, row } = context
  await read(pull(1), opened(2, 'b'), opened(3, 'c'))
  await vi.waitFor(() => expect(start).toHaveBeenCalledOnce())
  await tick()
  expect(checked(context)).toHaveLength(1)
  expect(row()).toMatchObject({ status: 'active', queued: 1 })
  await cancel()
  await tick()
  await vi.waitFor(() => expect(checked(context)).toHaveLength(2))
})

it('einer, der nur auf einen Menschen wartet, hält den nächsten nicht auf', async () => {
  const context = await world()
  const { read, start, tick } = context
  await read(pull(1), opened(2, 'b'), opened(3, 'c'))
  await vi.waitFor(() => expect(start).toHaveBeenCalledOnce())
  context.world.session = 'resting'
  await vi.waitFor(async () => {
    await tick()
    expect(checked(context)).toHaveLength(2)
  })
})

it('ein Pull Request aus einem Fork startet nichts, auch später nicht', async () => {
  const context = await world()
  const { read, tick } = context
  await read(pull(1), opened(2, 'b', { fork: true }))
  await tick()
  await read(pull(1), opened(2, 'b', { fork: true, draft: false }))
  await tick()
  expect(checked(context)).toEqual([])
})

it('steht die freigegebene Fassung nicht mehr da, startet nichts, und die Zeile sagt es', async () => {
  const context = await world()
  context.world.missing = true
  await context.read(pull(1), opened(2, 'b'))
  await context.tick()
  expect(checked(context)).toEqual([])
  expect(context.row()?.status).not.toBe('active')
})
