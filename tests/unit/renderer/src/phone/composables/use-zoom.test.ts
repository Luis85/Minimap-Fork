/** Die Finger auf einem Bild (remote-control/227): vergrößern, verschieben, Doppeltipp. */
import { shallowRef } from 'vue'
import { expect, it } from 'vitest'
import { useZoom } from '@src/renderer/src/phone/composables/use-zoom'

/** Ein Bild von 200 mal 200; die Punkte zählen von seiner Mitte aus. */
function picture() {
  const element = document.createElement('div')
  element.getBoundingClientRect = () => new DOMRect(0, 0, 200, 200)
  const zoom = useZoom(shallowRef(element))
  const finger = (pointerId: number, x: number, y: number, timeStamp = 0) =>
    ({ pointerId, clientX: 100 + x, clientY: 100 + y, timeStamp }) as PointerEvent
  const tap = (x: number, at: number) => {
    zoom.down(finger(1, x, 0, at))
    zoom.up(finger(1, x, 0, at))
  }
  return { zoom, finger, tap, shown: () => zoom.style.value.transform }
}
const WHOLE = 'translate(0px, 0px) scale(1)'

it('wechselt mit einem Doppeltipp, nicht mit zwei langsamen oder entfernten Tipps', () => {
  const { tap, shown } = picture()
  tap(0, 0)
  tap(0, 400)
  expect(shown()).toBe(WHOLE)
  tap(60, 500)
  expect(shown()).toBe(WHOLE)
  tap(60, 600)
  expect(shown()).toBe('translate(-90px, 0px) scale(2.5)')
  tap(0, 1_000)
  tap(0, 1_100)
  expect(shown()).toBe(WHOLE)
})

it('vergrößert mit zwei Fingern, verschiebt mit einem und übersieht einen, der nicht aufliegt', () => {
  const { zoom, finger, shown } = picture()
  zoom.move(finger(1, 10, 10))
  zoom.down(finger(1, -20, 0))
  zoom.down(finger(2, 20, 0, 10))
  zoom.move(finger(2, 60, 0))
  expect(shown()).toBe('translate(20px, 0px) scale(2)')
  zoom.up(finger(2, 60, 0))
  zoom.move(finger(1, -40, 0))
  expect(shown()).toBe('translate(0px, 0px) scale(2)')
  // Der zweite Finger gehört zu keinem Doppeltipp.
  zoom.up(finger(1, -40, 0))
  zoom.down(finger(1, 20, 0, 20))
  expect(shown()).toBe('translate(0px, 0px) scale(2)')
})
