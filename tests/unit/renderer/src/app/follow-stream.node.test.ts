/** Ein Strom des Katalogs im Fenster (workflow-board/71): Stand, Änderungen, Quittung, Abbruch und neuer Versuch. */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { followStream } from '@src/renderer/src/app/follow-stream'
import type { boardWatchMap } from '@src/shared/agent-api/operations/watch-the-board'
import type { MapData } from '@src/shared/project-map'
import { fakeApi } from '../../../api-module'

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

const map = (dropped: number): MapData => ({ nodes: [], folded: {}, dropped })

function follow() {
  const heard: [string, unknown][] = []
  const stop = followStream<typeof boardWatchMap>(
    'board.watch-map',
    { days: 7 },
    {
      snapshot: ({ dropped }) => heard.push(['stand', dropped]),
      change: ({ dropped }) => heard.push(['änderung', dropped]),
      failed: (reason) => heard.push(['fehler', reason])
    }
  )
  return { heard, stop }
}
const settle = () => vi.advanceTimersByTimeAsync(0)

it('übernimmt Stand und Änderungen und quittiert jedes Element', async () => {
  const { streams, operationStreams } = fakeApi()
  streams.stream('board.watch-map', () => map(1))
  const { heard, stop } = follow()
  await settle()
  streams.change('board.watch-map', map(2))
  expect(heard).toEqual([
    ['stand', 1],
    ['änderung', 2]
  ])
  expect(operationStreams.taken).toHaveBeenCalledTimes(2)
  expect(streams.open('board.watch-map')).toEqual([{ days: 7 }])
  stop()
  expect(streams.open('board.watch-map')).toEqual([])
  streams.change('board.watch-map', map(3))
  expect(heard).toHaveLength(2)
})

it('bricht der Strom ab, nennt es den Grund und beginnt neu; nach dem Abbestellen nicht mehr', async () => {
  const { streams } = fakeApi()
  streams.stream('board.watch-map', () => map(1))
  const { heard, stop } = follow()
  await settle()
  streams.breakOff('board.watch-map', 'operation-failed')
  expect(heard.at(-1)).toEqual(['fehler', 'operation-failed'])
  await vi.advanceTimersByTimeAsync(1_000)
  expect(heard.at(-1)).toEqual(['stand', 1])
  streams.breakOff('board.watch-map', 'operation-failed')
  stop()
  await vi.advanceTimersByTimeAsync(60_000)
  expect(heard.filter(([kind]) => kind === 'stand')).toHaveLength(2)
})

it('beginnt er gar nicht erst, versucht es das Fenster immer seltener', async () => {
  const { streams, operationStreams } = fakeApi()
  streams.stream('board.watch-map', () => ({ reason: 'operation-failed' }))
  const { heard, stop } = follow()
  await settle()
  expect(heard).toEqual([['fehler', 'operation-failed']])
  await vi.advanceTimersByTimeAsync(1_000 + 2_000 + 4_000)
  expect(operationStreams.subscribe).toHaveBeenCalledTimes(4)
  operationStreams.subscribe.mockRejectedValueOnce(new Error('weg'))
  await vi.advanceTimersByTimeAsync(8_000)
  expect(heard.at(-1)).toEqual(['fehler', new Error('weg')])
  stop()
})
