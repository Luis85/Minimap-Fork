// Messungen und Kosten in lauf.json: feste Reihenfolge, doppelte zusammengefasst, alte nach fester Regel verdichtet.
import { describe, expect, it } from 'vitest'
import { addToQuota, type Measurement, momentOf, quotaSchema } from '@scripts/leitstand/kontingent.ts'
import { readStrict } from '@scripts/leitstand/schema.ts'

const START = Date.parse('2026-01-05T00:00:00Z')
const at = (minutes: number, seconds = 0) =>
  `${new Date(START + (minutes * 60 + seconds) * 1000).toISOString().slice(0, 19)}Z`
const point = (minutes: number, used: number, part: Partial<Measurement> = {}): Measurement => ({
  account: 'Claude',
  minutes: 10080,
  at: at(minutes),
  used,
  resets: '2026-01-09T18:00:00Z',
  ...part
})
const add = (measurements: Measurement[], before?: Parameters<typeof addToQuota>[0]) =>
  addToQuota(before, { measurements, costs: [] })
const values = (measurements: Measurement[]) => add(measurements).measurements.map(({ at, used }) => [at, used])

describe('Anfügen', () => {
  it('ordnet nach Abo, Fenster und Zeit, gleich in welcher Reihenfolge die Messungen kommen', () => {
    const all = [
      point(60, 5, { account: 'Codex' }),
      point(60, 5),
      point(0, 3),
      point(60, 9, { minutes: 300, resets: at(300) }),
      point(0, 1, { group: 'Opus' })
    ]
    const result = add(all)
    expect(result.version).toBe(1)
    expect(result.measurements).toEqual([all[3], all[2], all[1], all[4], all[0]])
    expect(add(all.toReversed())).toEqual(result)
    expect(add(all, result)).toEqual(result)
  })

  it('fasst Messungen derselben Minute zusammen: der höchste Wert, die späteste Zeit, jede Ablehnung', () => {
    const same = [
      point(0, 52, { at: at(0, 3) }),
      point(0, 52, { at: at(0, 9) }),
      point(0, 51, { at: at(0, 20), limited: true })
    ]
    expect(add(same).measurements).toEqual([point(0, 52, { at: at(0, 9), limited: true })])
  })

  it('behält je Sitzung nur den jüngsten Stand der Kosten', () => {
    const cost = (session: string, minutes: number, usd: number) => ({ session, at: at(minutes), usd })
    const first = addToQuota(undefined, { measurements: [], costs: [cost('b', 5, 2), cost('a', 5, 3)] })
    const next = addToQuota(first, { measurements: [], costs: [cost('b', 9, 4), cost('a', 1, 1)] })
    expect(next.costs).toEqual([cost('a', 5, 3), cost('b', 9, 4)])
  })

  it('schreibt die Felder immer in derselben Folge, auch nach dem Lesen der eigenen Datei', () => {
    const mixed = { resets: null, overage: true, limited: true, used: 5, at: at(0), minutes: 300, account: 'Codex' }
    const written = JSON.stringify(add([mixed]))
    const again = readStrict(quotaSchema, JSON.parse(written), 'lauf.json')
    expect('ok' in again && JSON.stringify(add([], again.ok))).toBe(written)
    expect(JSON.stringify(add([mixed], 'ok' in again ? again.ok : undefined))).toBe(written)
  })

  it('kommt auch mit sehr vielen Messungen zurecht', () => {
    const many = Array.from({ length: 150_000 }, (_, index) => point(index, 50, { resets: '2027-01-09T18:00:00Z' }))
    expect(add(many).measurements.length).toBeLessThan(2700)
  })

  it('lässt unbekannte Felder einer neueren Fassung stehen', () => {
    const before = { version: 1 as const, measurements: [{ ...point(0, 1), neu: 'x' }], costs: [], neu: 1 }
    expect(add([point(5, 2)], before)).toMatchObject({ neu: 1, measurements: [{ neu: 'x' }, {}] })
  })
})

describe('Verdichten', () => {
  const dense = Array.from({ length: 4 * 24 * 30 }, (_, index) => point(index * 2, Math.floor(index / 40)))

  it('hält ab drei Stunden Alter eine Messung je Stunde, dazu die erste und die höchsten', () => {
    const kept = add(dense).measurements
    expect(kept.length).toBeLessThan(190)
    expect(kept[0]).toEqual(dense[0])
    expect(kept.at(-1)).toEqual(dense.at(-1))
    const last = Date.parse(kept.at(-1)?.at ?? '')
    expect(kept.filter((one) => last - Date.parse(one.at) <= 3 * 3_600_000)).toHaveLength(91)
  })

  it('kommt nach und nach zum selben Ergebnis wie auf einmal', () => {
    let step = add([])
    for (let from = 0; from < dense.length; from += 97) step = add(dense.slice(from, from + 97), step)
    expect(step).toEqual(add(dense))
  })

  it('behält die Stellen, an denen der Wert gefallen ist', () => {
    const rows: [number, number][] = [
      [0, 20],
      [10, 50],
      [20, 10],
      [30, 12],
      [600, 20]
    ]
    expect(values(rows.map(([minutes, used]) => point(minutes, used)))).toEqual(
      rows.map(([minutes, used]) => [at(minutes), used])
    )
  })

  it('behält von vergangenen Fenstern die erste und letzte Messung, und höchstens zwölf Fenster', () => {
    const windows = Array.from({ length: 20 }, (_, index) =>
      [0, 60, 120].map((minutes) =>
        point(index * 300 + minutes, minutes / 10, { minutes: 300, resets: at((index + 1) * 300) })
      )
    ).flat()
    const kept = add(windows).measurements
    expect(new Set(kept.map(({ resets }) => resets)).size).toBe(13)
    expect(kept).toHaveLength(12 * 2 + 3)
  })
})

describe('Zeitpunkte', () => {
  it.each(['2026-02-30T10:00:00Z', '9999-12-31T23:59:59-23:00', '0001-01-01T00:00:00Z', '2026-01-05T10:00:00'])(
    'nimmt %s nicht an',
    (value) => expect(momentOf(value)).toBeUndefined()
  )
  it('nimmt den 29. Februar und jede Zone', () => {
    expect(momentOf('2028-02-29T01:00:00+02:00')).toBe(Date.parse('2028-02-28T23:00:00Z'))
  })
})

describe('Schema', () => {
  const read = (value: unknown) => readStrict(quotaSchema, value, 'lauf.json')

  it('nimmt, was Anfügen schreibt, und eine leere Fassung', () => {
    const data = add([point(0, 1, { limited: true })])
    expect(read(JSON.parse(JSON.stringify(data)))).toEqual({ ok: data })
    expect(read({ version: 1 })).toEqual({ ok: { version: 1, measurements: [], costs: [] } })
  })

  it.each([
    [{ version: 2 }, 'version'],
    [{ version: 1, measurements: [point(0, 101)] }, 'measurements[0].used'],
    [{ version: 1, measurements: [point(0, 1.5)] }, 'measurements[0].used'],
    [{ version: 1, measurements: [point(0, 1, { minutes: 1e300 })] }, 'measurements[0].minutes'],
    [{ version: 1, costs: [{ session: 'a', at: at(0), usd: Infinity }] }, 'costs[0].usd'],
    [{ version: 1, measurements: [point(0, 1, { at: '2026-01-05T10:00:00' })] }, 'measurements[0].at'],
    [{ version: 1, measurements: [point(0, 1, { account: 'ich@beispiel.de' })] }, 'measurements[0].account'],
    [{ version: 1, costs: [{ session: 'a', at: at(0), usd: -1 }] }, 'costs[0].usd']
  ])('nennt das falsche Feld in %j', (value, field) => {
    expect(read(value)).toEqual({ problems: [expect.stringContaining(`lauf.json: ${field}: erwartet`)] })
  })
})
