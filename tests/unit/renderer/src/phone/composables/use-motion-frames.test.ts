/** Die Messung der Tastatur (remote-control/219): je Bild eine Reihe Zahlen, vom Antippen bis kurz nach dem Ende. */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import * as v from 'valibot'
import { effectScope } from 'vue'
import { useMotionFrames } from '@src/renderer/src/phone/composables/use-motion-frames'
import { MOTION_FIELDS, remoteMotion, type RemoteMotion } from '@src/shared/remote/motion'

const area = Object.assign(new EventTarget(), { width: 390, height: 780, pageTop: 0, offsetTop: 0, scale: 1 })
let scope = effectScope()
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'] })
  scope = effectScope()
  document.body.innerHTML = '<div class="remote"><header></header><textarea></textarea></div>'
})
afterEach(() => {
  scope.stop()
  vi.useRealTimers()
  document.body.innerHTML = ''
})
const field = () => document.querySelector('textarea')!

it('hält Lage und Meldungen fest und gibt jeden Ablauf einmal weiter', () => {
  const taken: RemoteMotion[] = []
  scope.run(() => useMotionFrames((motion) => taken.push(motion), area as unknown as VisualViewport))
  field().focus()
  vi.advanceTimersByTime(100)
  area.pageTop = 60
  area.dispatchEvent(new Event('scroll'))
  vi.advanceTimersByTime(1_300)
  expect(taken).toHaveLength(1)
  const [motion] = taken as [RemoteMotion]
  expect(v.is(remoteMotion, motion)).toBe(true)
  expect(motion).toMatchObject({ cause: 'opens', reports: [{ kind: 'pan' }] })
  const pan = MOTION_FIELDS.indexOf('pageTop')
  expect([motion.frames[0]?.[pan], motion.frames.at(-1)?.[pan]]).toEqual([0, 60])
  field().blur()
  vi.advanceTimersByTime(1_300)
  expect(taken.map(({ cause }) => cause)).toEqual(['opens', 'closes'])
})

it('misst nach dem Ausschalten nichts mehr', () => {
  const taken = vi.fn()
  scope.run(() => useMotionFrames(taken, area as unknown as VisualViewport))
  field().focus()
  scope.stop()
  vi.advanceTimersByTime(2_000)
  field().blur()
  vi.advanceTimersByTime(2_000)
  expect(taken).not.toHaveBeenCalled()
  expect(document.documentElement.style.getPropertyValue('--measured-safe-top')).toBe('')
})
