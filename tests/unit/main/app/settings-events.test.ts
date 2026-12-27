/** Die Ereignisse der Einstellungsschicht vor dem Sink (app-rahmen/120). */
import { expect, it, vi } from 'vitest'
import { settingsEvents } from '@src/main/app/settings-events'
import { createEventSink } from '@src/main/page/event-sink'
import { localEvents } from '@src/main/page/local-events'
import { settingKeySchema } from '@src/shared/setting-definitions/key'
import * as v from 'valibot'

const key = (name: string) => v.parse(settingKeySchema, `core.${name}`)

function sink() {
  const local = localEvents(vi.fn())
  return { publish: createEventSink({ boot: 'test', now: () => 0, outlets: [local] }).publish, on: local.on }
}

it('hält Zuhörer und Ereignisse, bis es den Sink gibt, und reicht danach durch', () => {
  const events = settingsEvents()
  const heard: string[] = []
  const stop = events.on('setting.changed', ({ payload }) => heard.push(payload.key))
  const never = vi.fn()
  events.on('setting.changed', never)()
  events.publish('setting.changed', { key: key('a') })
  expect(heard).toEqual([])
  events.connect(sink())
  events.publish('setting.changed', { key: key('b') })
  expect(heard).toEqual(['core.a', 'core.b'])
  stop()
  events.publish('setting.changed', { key: key('c') })
  expect(heard).toEqual(['core.a', 'core.b'])
  expect(never).not.toHaveBeenCalled()
})
