/** Der Stapel des Rechners (workflows/86) vom Lesen auf GitHub bis zum Lauf: Reihenfolge und Grenze. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { labels, pull } from '@tests/fakes/watched-pulls'
import { only } from './chain-harness'
import { setUp } from './harness'

beforeEach(() => void vi.useFakeTimers({ toFake: ['Date'] }))
afterEach(() => void vi.useRealTimers())

type App = Awaited<ReturnType<typeof setUp>>
const ready = (number: number, ...more: string[]) => pull(number, { labels: labels('ready-for-dev', ...more) })
/** Die Pull Requests der Läufe, der erste Lauf zuerst. */
const started = ({ runs }: Pick<App, 'runs'>) =>
  runs()
    .map((run) => run.pull?.number)
    .toReversed()
const two = () => [...only('implement'), ...only('implement').map((one) => ({ ...one, id: 'zwei' }))]

describe('Reihenfolge', () => {
  it('beginnt mit der Fastlane, dann nach Priorität, auch wenn alle mit demselben Lesen kamen', async () => {
    const context = await setUp({ parallel: 3 })
    await context.read(ready(2), ready(3, 'P2'), ready(4, 'fastlane'), ready(5, 'priority:p0'))
    await context.tick()
    expect(started(context)).toEqual(['4', '5', '3'])
  })

  it('nimmt die Labels von jetzt, nicht die beim Ereignis', async () => {
    const context = await setUp()
    await context.read(ready(2), ready(3), ready(4))
    await context.read(ready(2), ready(3), ready(4, 'fastlane'))
    await context.cancel()
    await context.tick()
    await context.tick()
    expect(started(context)).toEqual(['2', '4'])
  })

  it('gilt über alle Autopiloten der Umgebung', async () => {
    const context = await setUp({ definitions: two(), settings: { pullRequestsAtOnce: 1 } })
    await context.read(ready(2), ready(3, 'P1'))
    await context.tick()
    expect(started(context)).toEqual(['3'])
    expect(context.github.holder(2)).toBeUndefined()
  })
})

describe('Pull Requests zugleich', () => {
  it('beansprucht nicht mehr als erlaubt, sagt es in der Zeile und nimmt den nächsten, wenn einer fertig ist', async () => {
    const context = await setUp({ parallel: 5, settings: { pullRequestsAtOnce: 1 } })
    const { read, tick, row, github } = context
    await read(ready(2), ready(3))
    await tick()
    expect(started(context)).toEqual(['2'])
    expect(github.holder(3)).toBeUndefined()
    expect(row()).toMatchObject({ status: 'active', queued: 1, claim: { pull: 3, reason: 'limit' } })
    const calls = github.calls.length
    await tick()
    expect(github.calls).toHaveLength(calls)
    await read(ready(2, 'done'), ready(3))
    await tick()
    expect(started(context)).toEqual(['2', '3'])
    expect(row()?.claim).toBeUndefined()
  })

  it('lässt die Fastlane über die Grenze', async () => {
    const context = await setUp({ parallel: 5, settings: { pullRequestsAtOnce: 1 } })
    await context.read(ready(2), ready(3))
    await context.read(ready(2), ready(3), ready(4, 'fastlane'))
    await context.tick()
    expect(started(context)).toEqual(['2', '4'])
  })

  it('setzt nicht aus, wenn mehr als hundert offene warten', async () => {
    const context = await setUp({ parallel: 5, settings: { pullRequestsAtOnce: 1 } })
    await context.read(...Array.from({ length: 120 }, (_, index) => ready(index + 2)))
    expect(context.row()).toMatchObject({ status: 'active', queued: 119 })
  })
})
