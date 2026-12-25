/** Der sichtbare Teil neben der Tastatur: Safari verkleinert nur das Fenster, nicht die Seite. */
import { effectScope } from 'vue'
import { expect, it } from 'vitest'
import { useVisibleArea } from '@src/renderer/src/phone/composables/use-visible-area'

it('folgt der Tastatur, übersieht Vergrößern und die Leisten des Browsers und hört mit der Seite auf', () => {
  const area = Object.assign(new EventTarget(), { width: 390, height: 780, offsetTop: 0, scale: 1 })
  const change = (now: Partial<typeof area>) => {
    Object.assign(area, now)
    area.dispatchEvent(new Event('resize'))
  }
  const { style, dataset } = document.documentElement
  const shown = () => [
    style.getPropertyValue('--visible-height'),
    style.getPropertyValue('--visible-top'),
    dataset['keyboard'],
    dataset['low']
  ]
  const scope = effectScope()
  scope.run(() => useVisibleArea(area as unknown as VisualViewport))
  expect(shown()).toEqual(['780px', '0px', 'false', 'false'])
  change({ height: 700 })
  expect(shown()).toEqual(['700px', '0px', 'false', 'false'])
  // Ein geteiltes Fenster ist keine Tastatur: Die Reiter bleiben.
  change({ height: 440 })
  expect(shown()).toEqual(['440px', '0px', 'false', 'true'])
  const field = document.body.appendChild(document.createElement('textarea'))
  field.focus()
  change({ height: 440, offsetTop: 60 })
  expect(shown()).toEqual(['440px', '60px', 'true', 'true'])
  // Safari meldet den Versatz nach dem Schließen manchmal weiter.
  change({ height: 780 })
  expect(shown()).toEqual(['780px', '0px', 'false', 'false'])
  change({ height: 300, scale: 2 })
  expect(shown()[0]).toBe('780px')
  change({ width: 844, height: 340, scale: 1, offsetTop: 0 })
  expect(shown()).toEqual(['340px', '0px', 'false', 'true'])
  field.remove()
  scope.stop()
  change({ height: 200 })
  expect(shown()[0]).toBe('340px')
})
