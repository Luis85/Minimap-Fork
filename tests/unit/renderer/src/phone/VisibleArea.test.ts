/** Der sichtbare Teil neben der Tastatur: Safari verkleinert nur das Fenster, nicht die Seite. */
import { effectScope } from 'vue'
import { expect, it, vi } from 'vitest'
import { useVisibleArea } from '@src/renderer/src/phone/composables/use-visible-area'

it('folgt der Tastatur, übersieht Vergrößern und die Leisten des Browsers und hört mit der Seite auf', () => {
  const area = Object.assign(new EventTarget(), { width: 390, height: 780, pageTop: 0, scale: 1 })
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
  change({ height: 440, pageTop: 60 })
  expect(shown()).toEqual(['440px', '60px', 'true', 'true'])
  // Ein Rest bleibt in Safari nach dem Schließen stehen: Der Kopf folgt ihm, sonst ragte er oben hinaus.
  change({ height: 756, pageTop: 24 })
  expect(shown()).toEqual(['756px', '24px', 'false', 'false'])
  change({ height: 780, pageTop: 0 })
  change({ height: 300, scale: 2 })
  expect(shown()[0]).toBe('780px')
  change({ width: 844, height: 340, scale: 1, pageTop: 0 })
  expect(shown()).toEqual(['340px', '0px', 'false', 'true'])
  field.remove()
  scope.stop()
  change({ height: 200 })
  expect(shown()[0]).toBe('340px')
})

it('schiebt die Seite nach dem Tippen an ihren Anfang zurück, aber nicht beim Wechsel in ein anderes Feld', () => {
  vi.useFakeTimers()
  const back = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  const area = Object.assign(new EventTarget(), { width: 390, height: 440, pageTop: 60, scale: 1 })
  const fields = [1, 2].map(() => document.body.appendChild(document.createElement('textarea')))
  const scope = effectScope()
  try {
    scope.run(() => useVisibleArea(area as unknown as VisualViewport))
    fields[0]!.focus()
    fields[1]!.focus()
    vi.runAllTimers()
    expect(back).not.toHaveBeenCalled()
    fields[1]!.blur()
    vi.runAllTimers()
    expect(back).toHaveBeenCalledExactlyOnceWith(0, 0)
    fields[0]!.focus()
    fields[0]!.blur()
    scope.stop()
    vi.runAllTimers()
    expect(back).toHaveBeenCalledOnce()
  } finally {
    fields.forEach((field) => field.remove())
    back.mockRestore()
    vi.useRealTimers()
  }
})

it('hält nur vom Home-Bildschirm aus oben Platz frei', () => {
  const area = Object.assign(new EventTarget(), { width: 402, height: 812, pageTop: 0, scale: 1 })
  const { style } = document.documentElement
  const least = () => {
    const scope = effectScope()
    scope.run(() => useVisibleArea(area as unknown as VisualViewport))
    scope.stop()
    return style.getPropertyValue('--least-top')
  }
  expect(least()).toBe('')
  vi.stubGlobal('navigator', { standalone: true })
  expect(least()).toMatch(/^(20|62)px$/)
  vi.unstubAllGlobals()
  style.removeProperty('--least-top')
})
