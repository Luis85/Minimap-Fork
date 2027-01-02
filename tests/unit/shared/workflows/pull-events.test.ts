import { expect, it } from 'vitest'
import { keepsPullEvents, onPullEvents, pullEventsOf } from '@src/shared/workflows/pull-events'
import type { Trigger } from '@src/shared/workflows/triggers'

const OPENED = 'pull-requests.opened'
const PUSHED = 'pull-requests.commit-pushed'
const own: Trigger = { kind: 'event', event: OPENED, also: ['pull-requests.ready-for-review'], pullCommit: true }

it('hört statt auf die Ereignisse der Datei auf die gewählten, auch ohne eigenen Auslöser', () => {
  expect(onPullEvents(own, [PUSHED])).toEqual({ kind: 'event', event: PUSHED, pullCommit: true })
  expect(onPullEvents({ kind: 'manual' }, [OPENED, PUSHED, OPENED])).toEqual({
    ...{ kind: 'event', event: OPENED, also: [PUSHED], pullCommit: true }
  })
})

it.each<[string, Trigger, Parameters<typeof onPullEvents>[1]]>([
  ['ein Auslöser, der nicht genau einen Commit prüft', { kind: 'event', event: OPENED }, [PUSHED]],
  ['ein Zeitplan', { kind: 'schedule', minutes: 5, missed: 'skip', limit: 1 } as Trigger, [PUSHED]],
  ['ein Ereignis ohne Pull Request', own, ['ticket.moved']],
  ['ein Merge', own, ['pull-requests.merged']],
  ['kein Ereignis', own, []]
])('geht nicht: %s', (_, trigger, events) => {
  expect(onPullEvents(trigger, events)).toBeUndefined()
})

it('behält, was wartet, nur wenn kein Ereignis wegfällt und sonst alles gleich ist', () => {
  const more = onPullEvents(own, [PUSHED, ...pullEventsOf(own)!] as never)!
  expect(keepsPullEvents(own, more)).toBe(true)
  expect(keepsPullEvents(more, own)).toBe(false)
  expect(keepsPullEvents(own, { ...more, where: { base: 'main' } } as Trigger)).toBe(false)
  expect(keepsPullEvents({ kind: 'manual' }, own)).toBe(false)
})
