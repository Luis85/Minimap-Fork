import { describe, expect, it } from 'vitest'
import { DWELL_MS, rowDrag, type Landing } from '@src/renderer/src/phone/row-drag'

/** Je Ziffer eine Zeile auf dieser Ebene, 60 px hoch, ab 100 px. */
const list = (depths: string, height = 60) =>
  [...depths].map((depth, at) => ({ top: 100 + at * height, height, depth: Number(depth) }))
const spotOf = ({ spot }: Landing) => (spot ? `${spot.how} ${spot.at}` : 'bleibt')

describe('in einer flachen Liste', () => {
  it('fällt an die nächste Kante; oben und unten ist Schluss', () => {
    const at = (from: number, top: number) => rowDrag(list('000'), from, false).landing(top, 0)
    expect([100, 129, 131, 189, 191, 900].map((top) => at(0, top).gap)).toEqual([0, 0, 1, 1, 2, 2])
    expect([220, 191, 189, 131, 129, -50].map((top) => at(2, top).gap)).toEqual([2, 2, 1, 1, 0, 0])
    expect(spotOf(at(0, 160))).toBe('before 2')
    expect(spotOf(at(0, 900))).toBe('after 2')
  })

  it('hält genau eine Lücke in der Höhe der gezogenen offen, auch bei ungleichen Höhen', () => {
    const places = [
      { top: 0, height: 60, depth: 0 },
      { top: 60, height: 100, depth: 0 },
      { top: 160, height: 60, depth: 0 }
    ]
    const drag = rowDrag(places, 0, false)
    const landing = drag.landing(100, 0)
    expect([1, 2].map((at) => drag.shift(at, landing))).toEqual([-60, 0])
    expect(drag.gapTop(landing)).toBe(100)
    const home = drag.landing(0, 0)
    expect([1, 2].map((at) => drag.shift(at, home))).toEqual([0, 0])
  })

  it('ordnet nie unter, wie lange der Finger auch ruht', () => {
    const drag = rowDrag(list('000'), 0, false)
    drag.landing(190, 0)
    expect(drag.landing(190, 9 * DWELL_MS).spot?.how).not.toBe('into')
  })
})

describe('Unterordnen', () => {
  it('braucht über der Mitte eine Pause; davor wird sortiert', () => {
    const drag = rowDrag(list('000'), 2, true)
    expect(spotOf(drag.landing(125, 0))).toBe('before 0')
    expect(spotOf(drag.landing(125, DWELL_MS - 1))).toBe('before 0')
    expect(drag.landing(125, DWELL_MS)).toEqual({ gap: 1, depth: 1, under: 0, spot: { how: 'into', at: 0 } })
  })

  it('zittert der Finger, zählt die Pause weiter; bewegt er sich, beginnt sie neu', () => {
    const drag = rowDrag(list('000'), 2, true)
    drag.landing(125, 0)
    drag.landing(133, 300)
    expect(spotOf(drag.landing(120, DWELL_MS))).toBe('into 0')
    const other = rowDrag(list('000'), 2, true)
    other.landing(120, 0)
    other.landing(140, 300)
    expect(spotOf(other.landing(140, DWELL_MS))).not.toBe('into 0')
    expect(spotOf(other.landing(140, 300 + DWELL_MS))).toBe('into 0')
  })

  it('bleibt gewählt bis fast an den Rand der Zeile', () => {
    const drag = rowDrag(list('000'), 2, true)
    drag.landing(130, 0)
    drag.landing(130, DWELL_MS)
    expect(spotOf(drag.landing(109, DWELL_MS))).toBe('into 0')
    expect(spotOf(drag.landing(105, DWELL_MS))).toBe('before 0')
  })

  it('geht nicht unter den, unter dem sie schon steht, und nicht am Rand einer Zeile', () => {
    const drag = rowDrag(list('011'), 2, true)
    drag.landing(130, 0)
    expect(spotOf(drag.landing(130, DWELL_MS))).toBe('before 0')
    const rim = rowDrag(list('000'), 2, true)
    rim.landing(110, 0)
    expect(spotOf(rim.landing(110, DWELL_MS))).toBe('before 0')
  })
})

describe('zwischen zwei Ebenen', () => {
  // 0 mit den Kindern 1 und 2, danach 3 und 4.
  it('entscheidet, ob sie von oben oder unten kommt', () => {
    const drag = rowDrag(list('01100'), 4, true)
    expect(drag.landing(275, 0)).toEqual({ gap: 3, depth: 1, under: 0, spot: { how: 'after', at: 2 } })
    expect(drag.landing(285, 0)).toEqual({ gap: 3, depth: 0, under: undefined, spot: { how: 'before', at: 3 } })
  })

  it('das letzte Kind bleibt am alten Platz auf seiner Ebene und rückt erst deutlich darunter heraus', () => {
    const drag = rowDrag(list('0110'), 2, true)
    expect(spotOf(drag.landing(229, 0))).toBe('bleibt')
    expect(drag.landing(239, 0)).toMatchObject({ depth: 1, under: 0 })
    expect(drag.landing(241, 0)).toEqual({ gap: 2, depth: 0, under: undefined, spot: { how: 'before', at: 3 } })
  })

  it('am Ende der Liste landet sie von unten auf der obersten Ebene', () => {
    const drag = rowDrag(list('0011'), 0, true)
    expect(spotOf(drag.landing(270, 0))).toBe('after 3')
    expect(drag.landing(300, 0)).toEqual({ gap: 3, depth: 0, under: undefined, spot: { how: 'after', at: 1 } })
  })
})

it('nimmt Kinder mit: Sie sind kein Ziel, und ihr Platz schließt sich', () => {
  const drag = rowDrag(list('01200'), 0, true)
  expect([0, 1, 2, 3, 4].map((at) => drag.carried(at))).toEqual([false, true, true, false, false])
  const home = drag.landing(100, 0)
  // Die beiden folgenden rücken unter die Lücke, die nur so hoch ist wie die gezogene Zeile.
  expect([3, 4].map((at) => drag.shift(at, home))).toEqual([-120, -120])
  expect(spotOf(drag.landing(160, 0))).toBe('before 4')
})

it('Anheben ohne Bewegung ändert nichts, an keiner Stelle und auf keiner Ebene, wie lange der Finger auch ruht', () => {
  for (const depths of ['0', '000', '0110', '01210', '0112'])
    for (const from of [...depths].keys()) {
      const drag = rowDrag(list(depths), from, true)
      const top = 100 + from * 60
      for (const [tremble, now] of [
        [0, 0],
        [8, 600],
        [-8, 1200]
      ] as const)
        expect(spotOf(drag.landing(top + tremble, now)), `${depths} ${from}`).toBe('bleibt')
    }
})

it('bei ruhigem Finger springt die Lücke nicht, egal wo er liegt', () => {
  for (let top = 60; top < 460; top += 7) {
    const drag = rowDrag(list('011020'), 3, true)
    drag.landing(top, 0)
    const settled = drag.landing(top, DWELL_MS)
    for (let now = DWELL_MS; now < 3 * DWELL_MS; now += 90) expect(drag.landing(top, now)).toEqual(settled)
  }
})

describe('neben ihresgleichen (327)', () => {
  /** Epics (E) mit Features (a, b) darunter; `-` lässt sich nicht ordnen und bietet keinen Platz. */
  const slotted = (rows: string) =>
    [...rows].map((slot, at) => ({
      ...{ top: 100 + at * 60, height: 60, depth: slot === 'E' || slot === '=' ? 0 : 1 },
      slot: slot === '-' || slot === '=' ? undefined : slot
    }))
  const everywhere = (rows: string, from: number) => {
    const drag = rowDrag(slotted(rows), from, false)
    drag.landing(1000, 0)
    const spots = Array.from({ length: 200 }, (_, step) => spotOf(drag.landing(-100 + step * 10, step)))
    return [...new Set(spots)]
  }

  it('findet ein Feature nur in seinem Epic Platz, auch weit darüber und darunter', () => {
    expect(everywhere('EaaaEbb', 1)).toEqual(['bleibt', 'before 3', 'after 3'])
    expect(everywhere('EaaaEbb', 3)).toEqual(['before 1', 'before 2', 'bleibt'])
    // Hinter dem letzten kommt eine Zeile ohne Platz, etwa „weitere anzeigen“.
    expect(everywhere('Eaa-Eb', 1)).toEqual(['bleibt', 'after 2'])
    expect(everywhere('EaEb', 1)).toEqual(['bleibt'])
  })

  it('findet ein Epic nur zwischen Epics Platz, hinter allem, was unter dem letzten steht', () => {
    expect(everywhere('EaaEbEc=-', 0)).toEqual(['bleibt', 'before 5', 'after 5'])
    expect(everywhere('EaaEbEc=-', 5)).toEqual(['before 0', 'before 3', 'bleibt'])
    const drag = rowDrag(slotted('EaaEbEc=-'), 0, false)
    // Ohne die drei Gezogenen: Epic, b, Epic, c, dann erst die Lücke.
    expect(drag.landing(1000, 0)).toMatchObject({ gap: 4, depth: 0, spot: { how: 'after', at: 5 } })
  })
})
