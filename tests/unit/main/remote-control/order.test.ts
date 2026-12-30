// Die eigene Reihenfolge der Chats (remote-control/210).
import { expect, it, vi } from 'vitest'
import type { RemoteAction } from '@src/shared/remote'
import { remoteOrder } from '@src/main/device-sessions/order'
import { identityOf } from '@src/shared/remote/rows'
import { pairedDevice } from '../adapters/remote-control/paired-device'
import { computer, inTerminal, route } from './computer'

const yes = () => true
type Move = Extract<RemoteAction, { decision: 'move' }>
const moving = (id: string, beside: string, side: Move['side']): Move => ({ id, decision: 'move', beside, side })

/** Ein Rechner mit drei Terminal-Sessions, die das Handy nur liest. */
async function setUp() {
  const setup = await computer()
  const { chat, rows } = setup
  for (const [at, id] of ['a', 'b', 'c'].entries())
    rows.push(inTerminal(id, { location: 'terminal', lastActivity: 100 - at }))
  /** Wie das Handy sie zeigt: nach ihrem Platz. */
  const shown = async () =>
    (await chat.list())
      .filter(({ kind }) => kind === 'terminal')
      .toSorted((a, b) => a.rank! - b.rank!)
      .map(({ id }) => id)
  return { ...setup, shown }
}

it('behält den Platz bei neuem Status und neuer Aktivität; eine neue Session steht oben', async () => {
  const { rows, shown } = await setUp()
  const before = await shown()
  const last = rows.at(-1)!
  Object.assign(last, { status: 'needs-you', lastActivity: 9_999 })
  expect(await shown()).toEqual(before)
  rows.push(inTerminal('neu', { location: 'terminal', lastActivity: 1 }))
  const after = await shown()
  expect(after).toHaveLength(before.length + 1)
  expect(after.slice(1)).toEqual(before)
})

it('stellt ein Gespräch vor oder hinter ein anderes, auch nach einem Neustart, und meldet es den anderen Geräten', async () => {
  const { chat, sources, shown } = await setUp()
  const [a, b, c] = (await shown()) as [string, string, string]
  const phone = await route(chat)
  const changed = vi.fn()
  const watching = chat.watch('', changed)
  expect(await phone.post('/action', moving(c, a, 'before'))).toBe(204)
  expect(changed).toHaveBeenCalledOnce()
  expect(await shown()).toEqual([c, a, b])
  expect(await phone.post('/action', moving(c, a, 'after'))).toBe(204)
  expect(await shown()).toEqual([a, c, b])
  watching.dispose()
  const kept = [...sources.order.list()]
  expect(await shown()).toEqual([a, c, b])
  expect(sources.order.list()).toEqual(kept)
})

it('nimmt nichts an ohne das Recht, für Unbekanntes oder wenn es sich nicht speichern lässt', async () => {
  const { chat, sources, shown } = await setUp()
  const before = await shown()
  const [a, b] = before as [string, string]
  const reader = await pairedDevice(chat, [], { control: false, start: true })
  expect((await reader.call('/action', moving(b, a, 'before'))).status).toBe(403)
  expect(await chat.act(moving(b, crypto.randomUUID(), 'before'), yes)).toEqual({ reason: 'gone' })
  expect(await chat.act(moving(b, a, 'before'), () => false)).toEqual({ reason: 'gone' })
  expect(await chat.act(moving(a, a, 'before'), yes)).toEqual({ reason: 'changed' })
  sources.order.save = () => false
  expect(await chat.act(moving(b, a, 'before'), yes)).toEqual({ reason: 'failed' })
  expect(await shown()).toEqual(before)
})

it('vergisst über der Grenze die untersten Plätze, aber keinen einer Session, die es gibt', () => {
  const last = inTerminal('unten', {})
  let order = [...Array.from({ length: 2_000 }, (_, at) => `weg-${at}`), identityOf(last)]
  const store = { list: () => order, save: (next: readonly string[]) => !!(order = [...next]) }
  remoteOrder(store, () => undefined, yes).placesOf([inTerminal('neu', {}), last])
  expect(order).toHaveLength(2_000)
  expect([order[0], order.at(-1), order.at(-2)]).toEqual([
    identityOf(inTerminal('neu', {})),
    identityOf(last),
    'weg-1997'
  ])
})
