/** Baum und eigene Reihenfolge der Pull Requests (remote-control/317), wie sie der Rechner dem Handy schickt und ändert. */
import { noContent, noPast } from '@tests/fakes/pull-views'
import { expect, it } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import type { PrGlance } from '@src/shared/pull-request-view'
import { jsonPullOrder } from '@src/main/adapters/app-data/pull-order'
import { phoneNames } from '@src/main/device-sessions/phone-ids'
import { remotePulls } from '@src/main/device-sessions/pulls'
import { memoryAppData } from '@tests/fakes/app-data'
import { fakeClock } from '@tests/fakes/clock'

const yes = () => true
const glance = (id: string): PrGlance => ({
  id,
  title: id,
  stage: 'design',
  draft: true,
  review: false,
  blocked: false,
  blockers: []
})

/** `/shop` und seine Arbeitskopie gehören zum selben Projekt, mit den Pull Requests a, b und c. */
async function computer(appData = memoryAppData().appData) {
  const open = ['/shop', '/shop-kopie'].map((path) => ({ name: 'shop', path: absolutePath(path) }))
  const items = ['a', 'b', 'c'].map(glance)
  const clock = fakeClock(1_000_000)
  const source = {
    list: async () => ({ value: { project: 'shop', items: [...items], syncedAt: 400_000 } }),
    read: async () => ({ reason: 'missing' as const }),
    past: noPast,
    content: noContent,
    refresh: async () => ({ value: {} })
  }
  const pulls = remotePulls({
    source: () => source,
    handover: () => undefined,
    renewed: async () => undefined,
    handToAutopilot: async (_target, work) => work(),
    chatsOn: async () => new Map(),
    own: jsonPullOrder(appData),
    current: yes,
    now: clock.now,
    nameOf: phoneNames('schluessel'),
    remote: { openProjects: () => [...open], isOpen: (path) => open.some((project) => project.path === path) }
  })
  const { rows } = await pulls.list()
  const idOf = (title: string) => rows.find((row) => row.title === title)!.id
  const seen = rows.map(({ id }) => id)
  /** Je Titel, unter wem er steht und an welchem Platz. */
  async function shape() {
    clock.advance(10_000)
    const now = (await pulls.list()).rows
    return now.map((row) => [row.title, now.find(({ id }) => id === row.under)?.title, row.place])
  }
  return { pulls, open, items, idOf, seen, shape, appData }
}

it('beginnt ohne Baum, gilt für jedes Gerät und jede Arbeitskopie und übersteht den Neustart', async () => {
  const { pulls, idOf, seen, shape, appData, open } = await computer()
  expect(await shape()).toEqual(['a', 'b', 'c'].map((title) => [title, undefined, undefined]))
  expect(pulls.arrange({ pull: idOf('c'), spot: { how: 'into', at: idOf('a') }, seen }, yes)).toEqual({})
  const after = [
    ['a', undefined, 1],
    ['b', undefined, 2],
    ['c', 'a', 0]
  ]
  expect(await shape()).toEqual(after)
  open.shift()
  expect(await shape()).toEqual(after)
  expect(await (await computer(appData)).shape()).toEqual(after)
})

it('legt auch aus zwei Aufträgen kurz nacheinander keinen Kreis', async () => {
  const { pulls, idOf, shape } = await computer()
  const under = (pull: string, at: string) =>
    pulls.arrange({ pull: idOf(pull), spot: { how: 'into', at: idOf(at) }, seen: [] }, yes)
  expect([under('b', 'a'), under('a', 'b')]).toEqual([{}, { reason: 'within' }])
  expect((await shape()).map(([title, above]) => [title, above])).toEqual([
    ['a', undefined],
    ['b', 'a'],
    ['c', undefined]
  ])
})

it('lässt Kinder nach oben rücken, wenn ihr Übergeordneter gemergt ist', async () => {
  const { pulls, idOf, shape, items } = await computer()
  for (const [pull, at] of [
    ['b', 'a'],
    ['c', 'b']
  ] as const)
    pulls.arrange({ pull: idOf(pull), spot: { how: 'into', at: idOf(at) }, seen: [] }, yes)
  items.splice(1, 1)
  expect((await shape()).map(([title, above]) => [title, above])).toEqual([
    ['a', undefined],
    ['c', 'a']
  ])
})

it('ändert ohne Recht oder an Unbekanntem nichts', async () => {
  const { pulls, idOf, shape, items } = await computer()
  const spot = { how: 'top' } as const
  expect(pulls.arrange({ pull: idOf('b'), spot, seen: [] }, () => false)).toEqual({ reason: 'gone' })
  expect(pulls.arrange({ pull: 'fremd', spot, seen: [] }, yes)).toEqual({ reason: 'gone' })
  items.splice(0, 1)
  await shape()
  const beside = { how: 'before', at: idOf('a') } as const
  expect(pulls.arrange({ pull: idOf('b'), spot: beside, seen: [] }, yes)).toEqual({ reason: 'gone' })
})

it('nimmt genau den letzten Schritt zurück, auch den ersten, der die Reihenfolge anlegte', async () => {
  const { pulls, idOf, seen, shape } = await computer()
  const back = (title: string) => pulls.arrange({ pull: idOf(title), spot: { how: 'back' }, seen: [] }, yes)
  const start = await shape()
  expect(back('b')).toEqual({ reason: 'changed' })
  pulls.arrange({ pull: idOf('b'), spot: { how: 'before', at: idOf('a') }, seen }, yes)
  const once = await shape()
  pulls.arrange({ pull: idOf('c'), spot: { how: 'into', at: idOf('b') }, seen }, yes)
  expect(back('b')).toEqual({ reason: 'changed' })
  expect(back('c')).toEqual({})
  expect(await shape()).toEqual(once)
  expect(back('c')).toEqual({ reason: 'changed' })
  pulls.arrange({ pull: idOf('b'), spot: { how: 'top' }, seen: [] }, yes)
  expect(back('b')).toEqual({})
  expect(await shape()).toEqual(once)
  expect(start.every(([, , place]) => place === undefined)).toBe(true)
})

it('lässt beim Zurücknehmen stehen, was ein anderer inzwischen legte', async () => {
  const { pulls, idOf, shape } = await computer()
  pulls.arrange({ pull: idOf('b'), spot: { how: 'into', at: idOf('a') }, seen: [] }, yes)
  pulls.arrange({ pull: idOf('c'), spot: { how: 'into', at: idOf('a') }, seen: [] }, yes)
  const now = await shape()
  expect(pulls.arrange({ pull: idOf('b'), spot: { how: 'back' }, seen: [] }, yes)).toEqual({ reason: 'changed' })
  expect(await shape()).toEqual(now)
})
