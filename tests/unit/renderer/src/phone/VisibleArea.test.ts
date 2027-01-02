/** Der sichtbare Teil neben der Tastatur: Safari verkleinert nur das Fenster, nicht die Seite. */
import { effectScope } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useVisibleArea } from '@src/renderer/src/phone/composables/use-visible-area'

afterEach(() => {
  localStorage.clear()
  // Jede Seite beginnt ohne Tastatur; das Wurzelelement überlebt den Test.
  for (const name of ['keyboard', 'low', 'short', 'closing']) delete document.documentElement.dataset[name]
})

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
  scope.run(() => useVisibleArea(undefined, area as unknown as VisualViewport))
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
    scope.run(() => useVisibleArea(undefined, area as unknown as VisualViewport))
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
    scope.run(() => useVisibleArea(undefined, area as unknown as VisualViewport))
    scope.stop()
    return style.getPropertyValue('--least-top')
  }
  expect(least()).toBe('')
  vi.stubGlobal('navigator', { standalone: true })
  expect(least()).toMatch(/^(20|62)px$/)
  vi.unstubAllGlobals()
  style.removeProperty('--least-top')
})

/** Ein iPhone, dessen Tastatur erst `opens` meldet. */
function iphone(moved?: Parameters<typeof useVisibleArea>[0]) {
  vi.useFakeTimers()
  vi.stubGlobal('navigator', { standalone: false, maxTouchPoints: 5, userActivation: { isActive: true } })
  const area = Object.assign(new EventTarget(), { width: 390, height: 780, pageTop: 0, scale: 1 })
  const field = document.body.appendChild(document.createElement('textarea'))
  const scope = effectScope()
  scope.run(() => useVisibleArea(moved, area as unknown as VisualViewport))
  const { style, dataset } = document.documentElement
  return {
    area,
    field,
    height: () => Number.parseInt(style.getPropertyValue('--visible-height')),
    keyboard: () => dataset['keyboard'],
    report(now: Partial<typeof area>) {
      Object.assign(area, now)
      area.dispatchEvent(new Event('resize'))
    },
    end() {
      scope.stop()
      field.remove()
      vi.unstubAllGlobals()
      vi.useRealTimers()
    }
  }
}

it('macht auf dem iPhone schon beim Antippen Platz und übernimmt dann die gemessene Höhe (remote-control/74)', () => {
  const phone = iphone()
  try {
    phone.field.focus()
    expect(phone.height()).toBeLessThan(450)
    expect(phone.keyboard()).toBe('true')
    // Safari meldet zwischendurch noch die alte Höhe.
    phone.report({})
    expect(phone.height()).toBeLessThan(450)
    phone.report({ height: 470 })
    expect(phone.height()).toBe(470)
    vi.runAllTimers()
    expect(phone.height()).toBe(470)
    phone.field.blur()
    phone.report({ height: 780 })
    vi.runAllTimers()
    expect([phone.height(), phone.keyboard()]).toEqual([780, 'false'])
    phone.field.focus()
    expect(phone.height()).toBe(470)
  } finally {
    phone.end()
  }
})

it('gibt den Platz zurück, wenn keine Tastatur kommt, und macht danach keinen mehr', () => {
  const phone = iphone()
  try {
    phone.field.focus()
    vi.runAllTimers()
    expect([phone.height(), phone.keyboard()]).toEqual([780, 'false'])
    phone.field.blur()
    phone.field.focus()
    expect(phone.height()).toBe(780)
  } finally {
    phone.end()
  }
})

it('macht keinen Platz für ein gesperrtes Feld, ohne Tipper und wenn der Fokus gleich wieder geht', () => {
  const phone = iphone()
  try {
    phone.field.readOnly = true
    phone.field.focus()
    expect(phone.height()).toBe(780)
    phone.field.blur()
    phone.field.readOnly = false
    phone.field.focus()
    phone.field.blur()
    expect(phone.height()).toBe(780)
    vi.stubGlobal('navigator', { standalone: false, maxTouchPoints: 5, userActivation: { isActive: false } })
    phone.field.focus()
    expect(phone.height()).toBe(780)
  } finally {
    phone.end()
  }
})

describe('Eine Bewegung mit der Tastatur (remote-control/219)', () => {
  const { dataset } = document.documentElement

  it('nimmt den Platz beim Schließen zurück, bevor Safari es meldet, und hört dabei nicht auf die alte Höhe', () => {
    const phone = iphone()
    try {
      phone.field.focus()
      phone.report({ height: 470 })
      phone.field.blur()
      vi.advanceTimersByTime(1)
      expect([phone.height(), phone.keyboard()]).toEqual([780, 'false'])
      // Unten stehen jetzt die Reiter, wo eben noch „Senden“ war.
      expect(dataset['closing']).toBe('true')
      phone.report({ height: 470, pageTop: 3 })
      expect(phone.height()).toBe(780)
      phone.report({ height: 780, pageTop: 0 })
      expect(dataset['closing']).toBeUndefined()
      vi.runAllTimers()
      expect([phone.height(), phone.keyboard()]).toEqual([780, 'false'])
    } finally {
      phone.end()
    }
  })

  it('gibt den unteren Rand auch frei, wenn Safari nichts meldet, und lässt beim Wechsel des Felds alles stehen', () => {
    const phone = iphone()
    const other = document.body.appendChild(document.createElement('textarea'))
    try {
      phone.field.focus()
      phone.report({ height: 470 })
      other.focus()
      vi.advanceTimersByTime(1)
      expect([phone.height(), phone.keyboard()]).toEqual([470, 'true'])
      other.blur()
      phone.area.height = 780
      vi.runAllTimers()
      expect(dataset['closing']).toBeUndefined()
      expect(phone.height()).toBe(780)
    } finally {
      other.remove()
      phone.end()
    }
  })

  it('lässt den Kopf neben der Tastatur, wie er ist; niedriger wird er nur quer', () => {
    const phone = iphone()
    try {
      phone.field.focus()
      phone.report({ height: 470 })
      expect([dataset['low'], dataset['short']]).toEqual(['true', 'false'])
      phone.report({ width: 844, height: 340 })
      expect(dataset['short']).toBe('true')
    } finally {
      phone.end()
    }
  })

  it('kennt die Höhe der Tastatur auch nach dem Neuladen und folgt einer anderen', () => {
    const first = iphone()
    first.field.focus()
    first.report({ height: 470 })
    first.end()
    const again = iphone()
    try {
      again.field.focus()
      expect(again.height()).toBe(470)
      again.report({ height: 430 })
      expect(again.height()).toBe(430)
    } finally {
      again.end()
    }
  })

  describe('gleitet', () => {
    const boxes = { height: 780, edge: 720 }
    function moved() {
      const panes = document.createElement('div')
      const frame = document.createElement('div')
      const cancel = vi.fn()
      const animate = vi.fn(() => ({ cancel }) as unknown as Animation)
      frame.animate = animate as never
      frame.getBoundingClientRect = () => ({ height: boxes.height }) as DOMRect
      panes.getBoundingClientRect = () => ({ bottom: boxes.edge }) as DOMRect
      return { parts: () => ({ frame, panes }), animate, cancel }
    }

    it('erst vor dem nächsten Bild von der alten Unterkante aus; dieselbe Höhe beginnt nichts von vorn', () => {
      const { parts, animate } = moved()
      const phone = iphone(parts)
      try {
        phone.field.focus()
        expect(phone.height()).toBeLessThan(450)
        expect(animate).not.toHaveBeenCalled()
        // Ohne die Navigation reicht der Inhalt bis an den Rand des Rahmens.
        boxes.edge = 780
        vi.advanceTimersByTime(20)
        expect(animate).toHaveBeenLastCalledWith([{ height: '720px', offset: 0 }], expect.anything())
        phone.report({ height: phone.height() })
        const begun = animate.mock.calls.length
        phone.report({})
        expect(animate).toHaveBeenCalledTimes(begun)
      } finally {
        boxes.edge = 720
        phone.end()
      }
    })

    it('nicht, wenn jemand weniger Bewegung will oder Safari die Seite doch verschob', () => {
      const { parts, animate, cancel } = moved()
      vi.stubGlobal('matchMedia', () => ({ matches: true }))
      const still = iphone(parts)
      still.field.focus()
      vi.advanceTimersByTime(20)
      still.report({ height: 470 })
      still.end()
      expect(animate).not.toHaveBeenCalled()
      const phone = iphone(parts)
      try {
        phone.field.focus()
        vi.advanceTimersByTime(20)
        expect(animate).toHaveBeenCalled()
        animate.mockClear()
        phone.report({ height: 460, pageTop: 40 })
        expect(cancel).toHaveBeenCalled()
        expect(animate).not.toHaveBeenCalled()
      } finally {
        phone.end()
      }
    })
  })
})

describe('Das Feld liegt beim Antippen in der Mitte (remote-control/219)', () => {
  /** Ein Feld, das wie das Eingabefeld unten im Rahmen steht: `under` Pixel über dessen Kante, `tall` hoch. */
  function placed(phone: ReturnType<typeof iphone>, under: number, tall: number) {
    vi.spyOn(phone.field, 'getBoundingClientRect').mockImplementation(() => {
      const shift = Number.parseFloat(phone.field.style.translate.split(' ')[1] ?? '0')
      return new DOMRect(0, phone.height() - under - tall + shift, 300, tall)
    })
    return () => {
      const { top, bottom } = phone.field.getBoundingClientRect()
      return (top + bottom) / 2
    }
  }

  it.each([
    ['einer Zeile', 44],
    ['mehreren Zeilen', 190]
  ])('mit %s: iOS findet es dort, wo es das Feld hinrückte, und gleich danach steht es wieder unten', (_, tall) => {
    const phone = iphone()
    try {
      const middle = placed(phone, 58, tall)
      phone.field.focus()
      expect(middle()).toBeCloseTo(phone.height() / 2)
      vi.advanceTimersToNextFrame()
      expect(phone.field.style.translate).toBe('')
      expect(middle()).toBe(phone.height() - 58 - tall / 2)
    } finally {
      phone.end()
    }
  })

  it.each([
    ['oben im Bild', 300],
    ['noch unter der Tastatur', -60]
  ])('lässt ein Feld in Ruhe, das %s liegt', (_, under) => {
    const phone = iphone()
    try {
      placed(phone, under, 44)
      phone.field.focus()
      expect(phone.field.style.translate).toBe('')
    } finally {
      phone.end()
    }
  })
})

it('hält neben der Tastatur die Seite fest und lässt rollen, was rollen kann, auch mit zwei Fingern', () => {
  const phone = iphone()
  const list = document.body.appendChild(document.createElement('div'))
  list.style.overflowY = 'auto'
  const heights = { scrollHeight: 900, clientHeight: 300 }
  for (const [name, value] of Object.entries(heights)) Object.defineProperty(list, name, { value })
  const swipe = (on: Element, touches = 1, cancelable = true): boolean => {
    const event = new Event('touchmove', { bubbles: true, cancelable })
    Object.defineProperty(event, 'touches', { value: { length: touches } })
    on.dispatchEvent(event)
    return event.defaultPrevented
  }
  try {
    expect(swipe(document.body)).toBe(false)
    phone.field.focus()
    expect(swipe(document.body)).toBe(true)
    expect(swipe(document.body, 2)).toBe(false)
    expect(swipe(document.body, 1, false)).toBe(false)
    expect(swipe(list)).toBe(false)
  } finally {
    list.remove()
    phone.end()
  }
})
