/** Ein Agent wird nicht von dem geweckt, was aus Minimaps Datenordner kommt (agenten-zugriff/65, remote-control/85). */
import { expect, it } from 'vitest'
import type { CoreEvent } from '@src/shared/contract/events'
import { openToAgents } from '@src/main/device-sessions/wake-feed'

const closedOne = 'zu'
const eventOf = (id: string): CoreEvent => ({ name: 'x.y', id, at: 1, payload: {} }) as unknown as CoreEvent

function setup(closed: (id: string) => Promise<boolean> = async (id) => id === closedOne) {
  let publish = (_event: ReturnType<typeof eventOf>): void => {}
  let stopped = false
  const kept = ['a', closedOne, 'b'].map(eventOf)
  const feed = openToAgents(
    {
      every(handler) {
        publish = handler
        return () => void (stopped = true)
      },
      async since(_cursor, keep = () => true) {
        const events = []
        for (const event of kept) if (await keep(event)) events.push(event)
        return { events, more: false }
      }
    },
    ({ id }) => closed(id)
  )
  return { feed, publish: (id: string) => publish(eventOf(id)), stopped: () => stopped }
}
const settled = () => new Promise((resolve) => setTimeout(resolve, 5))

it('lässt live und beim Nachlesen weg, was im Datenordner geschah', async () => {
  const { feed, publish } = setup()
  const heard: string[] = []
  feed.every(({ id }) => void heard.push(id))
  for (const id of ['a', closedOne, 'b']) publish(id)
  await settled()
  expect(heard).toEqual(['a', 'b'])
  expect(await feed.since(undefined)).toMatchObject({ events: [{ id: 'a' }, { id: 'b' }] })
  expect(await feed.since(undefined, ({ id }) => id !== 'a')).toMatchObject({ events: [{ id: 'b' }] })
})

it('hält die Reihenfolge, auch wenn die erste Frage länger dauert', async () => {
  const { feed, publish } = setup(async (id) => {
    if (id === 'a') await new Promise((resolve) => setTimeout(resolve, 2))
    return false
  })
  const heard: string[] = []
  feed.every(({ id }) => void heard.push(id))
  publish('a')
  publish('b')
  await settled()
  expect(heard).toEqual(['a', 'b'])
})

it('gibt nichts weiter, wenn die Frage scheitert oder niemand mehr hört', async () => {
  const failing = setup(() => Promise.reject(new Error('weg')))
  const heard: string[] = []
  failing.feed.every(({ id }) => void heard.push(id))
  failing.publish('a')
  const over = setup()
  const stop = over.feed.every(({ id }) => void heard.push(id))
  over.publish('a')
  stop()
  await settled()
  expect(heard).toEqual([])
  expect(over.stopped()).toBe(true)
})
