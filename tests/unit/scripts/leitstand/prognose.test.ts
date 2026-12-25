// Tempo, Prognose und Reichweite aus Messungen: reine Rechnung mit übergebener Zeit, von Hand nachgerechnet.
import { describe, expect, it } from 'vitest'
import type { Measurement } from '@scripts/leitstand/kontingent.ts'
import { quotaForecast } from '@scripts/leitstand/prognose.ts'

const DAY = '2026-01-05T'
const point = (time: string, used: number, part: Partial<Measurement> = {}): Measurement => ({
  account: 'Claude',
  minutes: 10080,
  at: `${DAY}${time}:00Z`,
  used,
  resets: `${DAY}18:00:00Z`,
  ...part
})
type Work = { built?: string[]; open?: number }
const all = (measurements: Measurement[], now = '12:00', work: Work = {}) =>
  quotaForecast({ measurements }, { now: Date.parse(`${DAY}${now}:00Z`), built: [], ...work })
const one = (...given: Parameters<typeof all>) => {
  const [state, ...more] = all(...given)
  if (!state || more.length) throw new Error('genau ein Fenster erwartet')
  return state
}

describe('Tempo und Stand beim Zurücksetzen', () => {
  it('rechnet den Rundungsfehler beider Enden in die Spanne', () => {
    // 20 Punkte in 4 h, je Ende ±0,5: 19/4 bis 21/4. Bis 18 Uhr 6 h: 39,5 + 28,5 = 68 und 40,5 + 31,5 = 72.
    const state = one([point('08:00', 20), point('12:00', 40)])
    expect(state).toMatchObject({ used: 40, left: 60, resets: `${DAY}18:00:00Z`, basis: { count: 2 } })
    expect(state.forecast).toEqual({
      outcome: 'lasts',
      overall: { from: 4.75, to: 5.25 },
      recent: { reason: 'too-short' },
      hours: { measured: 4, ahead: 6 },
      atReset: { from: 68, to: 72 }
    })
  })

  it('nimmt für die Spanne das ganze Fenster und die letzten zwei Stunden', () => {
    // Zuletzt 10 Punkte in 2 h: 4,5 bis 5,5. Insgesamt 12 in 6 h: 11/6 bis 13/6.
    const { forecast } = one([point('06:00', 20), point('10:00', 22), point('12:00', 32)])
    expect(forecast).toMatchObject({
      overall: { from: 11 / 6, to: 13 / 6 },
      recent: { from: 4.5, to: 5.5, since: `${DAY}10:00:00Z` },
      atReset: { from: 42, to: 66 }
    })
  })

  it('nimmt das jüngste Tempo auch, wenn es das langsamere ist', () => {
    // Zuletzt 2 Punkte in 2 h: 0,5 bis 1,5; insgesamt 22 in 4 h: 5,25 bis 5,75. 31,5 + 3 = 34,5 und 32,5 + 34,5 = 67.
    const { forecast } = one([point('08:00', 10), point('10:00', 30), point('12:00', 32)])
    expect(forecast).toMatchObject({ recent: { from: 0.5, to: 1.5 }, atReset: { from: 34, to: 67 } })
  })

  it('nennt nie 100 %, solange es reicht', () => {
    // 40 Punkte in 5 h: 7,8 bis 8,2. 50,5 + 49,2 = 99,7.
    const { forecast } = one([point('07:00', 10), point('12:00', 50)])
    expect(forecast).toMatchObject({ outcome: 'lasts', atReset: { from: 96, to: 99 } })
  })

  it('sagt nichts doppelt, wenn alle Messungen in den letzten zwei Stunden liegen', () => {
    const { forecast } = one([point('11:00', 20), point('12:00', 22)])
    expect(forecast).toMatchObject({ recent: { reason: 'same' } })
  })

  it('bleibt bei stehendem Verbrauch beim gemessenen Wert', () => {
    const { forecast } = one([point('10:00', 20), point('12:00', 20)])
    expect(forecast).toMatchObject({ overall: { from: 0, to: 0.5 }, atReset: { from: 20, to: 24 } })
  })
})

describe('Was die Spanne nicht enger machen darf', () => {
  it('nimmt einen Punkt Rückgang als alte Antwort: Es gilt der höchste Wert, und das Tempo ist nicht genau null', () => {
    expect(one([point('10:00', 50), point('12:00', 49)])).toMatchObject({
      used: 50,
      left: 50,
      forecast: { overall: { from: 0, to: 0.5 }, atReset: { from: 50, to: 54 } }
    })
  })

  it('rechnet bei 99 % mit fast 100: Es kann im nächsten Augenblick leer sein', () => {
    // 10 Punkte in 2 h, oben 1 statt 0,5: bis 5,75 je Stunde.
    const { forecast } = one([point('10:00', 89), point('12:00', 99)])
    expect(forecast).toMatchObject({ overall: { from: 4.5, to: 5.75 }, empty: { from: `${DAY}12:00:00Z` } })
  })

  it('misst die Hochrechnung bis zum Leerwerden, nicht bis zum Zurücksetzen', () => {
    const { forecast } = one([point('08:00', 40), point('12:00', 80)])
    expect(forecast).toMatchObject({ hours: { measured: 4, ahead: 127 / 60 } })
  })
})

describe('Wann es leer ist', () => {
  it('nennt die Spanne, wenn es auch beim langsamen Tempo vor dem Zurücksetzen leer ist', () => {
    // 40 Punkte in 4 h: 9,75 bis 10,25. 80 % um 12 Uhr: 19,5/10,25 = 1 h 54 min 9 s, 20,5/9,75 = 2 h 6 min 9 s.
    const { forecast } = one([point('08:00', 40), point('12:00', 80)])
    expect(forecast).toMatchObject({
      outcome: 'runs-out',
      atReset: { from: 100, to: 100 },
      empty: { from: `${DAY}13:54:00Z`, to: `${DAY}14:07:00Z` }
    })
  })

  it('sagt „vielleicht“, wenn nur das schnellere Tempo es leert', () => {
    // 34 Punkte in 4 h: 8,25 bis 8,75. 50 % um 12 Uhr: 49,5 + 49,5 = 99, 50,5 + 52,5 = 103.
    const { forecast } = one([point('08:00', 16), point('12:00', 50)])
    expect(forecast).toMatchObject({ outcome: 'may-run-out', atReset: { from: 99, to: 100 } })
    expect(forecast).toHaveProperty('empty', { from: `${DAY}17:39:00Z` })
  })

  it.each([
    ['100 %', { used: 100 }],
    ['eine Ablehnung bei 99 %', { used: 99, limited: true }]
  ])('nennt %s leer, ohne ein Tempo zu brauchen', (_, part) => {
    const state = one([{ ...point('12:00', 0), ...part }])
    expect(state.forecast).toEqual({ outcome: 'empty' })
  })
})

describe('Wann es keine Prognose gibt', () => {
  it.each<[string, Measurement[], string, string]>([
    ['eine Messung', [point('12:00', 40)], '12:00', 'one-measurement'],
    ['zwei Messungen in 29 Minuten', [point('11:31', 40), point('12:00', 45)], '12:00', 'too-short'],
    ['eine Messung älter als zwei Stunden', [point('08:00', 20), point('12:00', 40)], '14:01', 'stale'],
    ['ein vergangenes Zurücksetzen', [point('17:00', 20), point('17:50', 40)], '18:00', 'expired'],
    ['100 % aus einem vergangenen Fenster', [point('17:50', 100)], '18:00', 'expired'],
    [
      'ein unbekanntes Zurücksetzen',
      [point('08:00', 20, { resets: null }), point('12:00', 40, { resets: null })],
      '12:00',
      'no-reset'
    ]
  ])('nennt den Grund: %s', (_, measurements, now, reason) => {
    expect(one(measurements, now).forecast).toEqual({ reason })
  })

  it('rechnet genau an den Grenzen: 30 Minuten Abstand, zwei Stunden Alter', () => {
    expect(one([point('11:30', 40), point('12:00', 45)], '14:00').forecast).toHaveProperty('outcome')
  })
})

describe('Welche Messungen zählen', () => {
  const other = { resets: '2026-01-08T09:00:00Z' }

  it('rechnet nicht aus zwei Abos unter einem Namen', () => {
    const measurements = [
      point('09:00', 20),
      point('10:00', 70, other),
      point('11:00', 30),
      point('11:30', 72, other),
      point('12:00', 40)
    ]
    const built = Array.from({ length: 5 }, () => `${DAY}10:00:00Z`)
    expect(one(measurements, '12:00', { built })).toMatchObject({
      used: 40,
      forecast: { reason: 'mixed' },
      reach: { reason: 'mixed' }
    })
  })

  it('hält ein vorzeitiges Zurücksetzen mit einer verspäteten Antwort nicht für zwei Abos', () => {
    const late = [point('08:00', 60), point('10:00', 1, other), point('10:01', 61), point('12:00', 5, other)]
    expect(one(late)).toMatchObject({ used: 5, forecast: { outcome: 'runs-out' } })
  })

  it('bleibt beim neuen Fenster, wenn danach noch eine Antwort aus dem alten kommt', () => {
    const past = { resets: `${DAY}10:00:00Z` }
    expect(one([point('09:00', 80, past), point('10:01', 2), point('10:03', 81, past)], '10:30')).toMatchObject({
      used: 2,
      forecast: { reason: 'one-measurement' }
    })
  })

  it('trennt nicht, was dasselbe Zurücksetzen um Sekunden verschieden nennt', () => {
    const measurements = [
      point('08:00', 20, { resets: `${DAY}18:00:29Z` }),
      point('12:00', 40, { resets: `${DAY}18:00:31Z` })
    ]
    expect(one(measurements)).toMatchObject({ basis: { count: 2 }, forecast: { outcome: 'lasts' } })
  })

  it('beginnt nach dem Zurücksetzen neu', () => {
    const next = { resets: '2026-01-12T10:00:00Z' }
    const old = [point('08:00', 80, { resets: `${DAY}10:00:00Z` }), point('09:50', 95, { resets: `${DAY}10:00:00Z` })]
    expect(one([...old, point('10:30', 1, next)])).toMatchObject({
      used: 1,
      forecast: { reason: 'one-measurement' },
      dropped: false
    })
    expect(one([...old, point('10:30', 1, next), point('11:30', 3, next)])).toMatchObject({
      basis: { count: 2, from: `${DAY}10:30:00Z`, to: `${DAY}11:30:00Z` },
      forecast: { overall: { from: 1, to: 3 } }
    })
  })

  it('beginnt nach einem Rückgang neu und sagt es, übergeht aber einen Punkt Schwankung', () => {
    expect(one([point('08:00', 50), point('10:00', 20), point('12:00', 30)])).toMatchObject({
      dropped: true,
      basis: { count: 2 },
      forecast: { overall: { from: 4.5, to: 5.5 } }
    })
    expect(one([point('08:00', 50), point('10:00', 49), point('12:00', 58)])).toMatchObject({
      dropped: false,
      basis: { count: 3 },
      forecast: { overall: { from: 1.75, to: 2.25 } }
    })
  })

  it('übergeht Messungen nach der übergebenen Zeit', () => {
    const measurements = [point('08:00', 20), point('12:00', 40), point('13:00', 90)]
    expect(one(measurements, '12:30')).toEqual(one(measurements.slice(0, 2), '12:30'))
    expect(all(measurements, '07:00')).toEqual([])
  })

  it('führt jedes Abo und jedes Fenster für sich, in fester Reihenfolge', () => {
    const measurements = [
      point('12:00', 40),
      point('12:00', 9, { account: 'Codex' }),
      point('12:00', 7, { minutes: 300 }),
      point('12:00', 3, { group: 'Opus' })
    ]
    const names = (list: Measurement[]) =>
      all(list).map(({ account, minutes, group, used }) => [account, minutes, group, used])
    expect(names(measurements)).toEqual([
      ['Claude', 300, undefined, 7],
      ['Claude', 10080, undefined, 40],
      ['Claude', 10080, 'Opus', 3],
      ['Codex', 10080, undefined, 9]
    ])
    expect(names(measurements.toReversed())).toEqual(names(measurements))
  })
})

describe('Reichweite', () => {
  const measurements = [point('08:00', 20), point('12:00', 40)]
  const built = ['08:30', '09:00', '10:00', '11:00', '12:00'].map((time) => `${DAY}${time}:00Z`)

  it('rechnet Punkte je Ticket, Tickets im Rest und volle Fenster', () => {
    // 19 bis 21 Punkte auf 5 Tickets: 3,8 bis 4,2. Rest 59,5 bis 60,5: 14 bis 15. 50 Tickets: 190 bis 210 %.
    const outside = [`${DAY}08:00:00Z`, `${DAY}12:00:01Z`, '2026-01-05T14:30:00+02:00']
    expect(one(measurements, '12:00', { built: [...built, ...outside], open: 50 }).reach).toEqual({
      built: 5,
      perTicket: { from: 3.8, to: 4.2 },
      left: { from: 14, to: 15 },
      open: 50,
      windows: { from: 1.9, to: 2.1 }
    })
    expect(one(measurements, '12:00', { built }).reach).not.toHaveProperty('windows')
  })

  it('nennt nach oben keine Grenze, wenn der Verbrauch in der Rundung verschwindet', () => {
    const { reach } = one([point('08:00', 20), point('12:00', 21)], '12:00', { built })
    expect(reach).toMatchObject({ perTicket: { from: 0, to: 0.4 }, left: { from: 196 } })
    expect(reach).not.toHaveProperty('left.to')
  })

  it('zählt keinen Merge, dessen Zeit am Rechner hinge', () => {
    const local = built.map((time) => time.replace('Z', ''))
    expect(one(measurements, '12:00', { built: local }).reach).toEqual({ reason: 'few-tickets', built: 0 })
  })

  it('hat für nichts mehr übrig, wenn es leer ist', () => {
    const { reach } = one([point('08:00', 20), point('12:00', 100)], '12:00', { built })
    expect(reach).toMatchObject({ left: { from: 0, to: 0 } })
  })

  it('schätzt erst ab fünf Tickets und nie aus veralteten oder zu wenigen Messungen', () => {
    expect(one(measurements, '12:00', { built: built.slice(1) }).reach).toEqual({ reason: 'few-tickets', built: 4 })
    expect(one(measurements, '15:00', { built }).reach).toEqual({ reason: 'stale' })
    expect(one(measurements.slice(1), '12:00', { built }).reach).toEqual({ reason: 'one-measurement' })
  })
})
