import { expect, it } from 'vitest'
import { accountLimit, latestWindows } from '@src/shared/accounts/limit'

const now = 1000
const window = (used: number, resetsAt: number | null, more = {}) => ({
  used,
  resetsAt,
  minutes: 300,
  reportedAt: 0,
  ...more
})
const limit = (...windows: ReturnType<typeof window>[]) => accountLimit({ windows }, now)

it('ist erst bei einem ganz verbrauchten, noch nicht zurückgesetzten Fenster am Limit', () => {
  expect(limit()).toBeUndefined()
  expect(limit(window(99.9, 2000))).toBeUndefined()
  expect(limit(window(100, 1000))).toBeUndefined()
  expect(limit(window(100, 2000), window(20, 9000))).toEqual({ until: 2000 })
})

it('nennt den spätesten Zeitpunkt und keinen, wenn einer fehlt', () => {
  expect(limit(window(100, 2000), window(100, 9000, { minutes: 10080 }))).toEqual({ until: 9000 })
  expect(limit(window(100, 2000), window(100, null, { minutes: 10080 }))).toEqual({})
})

it('sperrt das Konto nicht wegen einer Modellgruppe', () => {
  expect(limit(window(100, 2000, { group: 'Modelle' }))).toBeUndefined()
})

it('behält je Fenster die jüngste Meldung', () => {
  const old = window(100, 2000)
  const recent = window(3, 5000, { reportedAt: 5 })
  const week = window(40, null, { minutes: 10080 })
  expect(latestWindows([old, week, recent])).toEqual([recent, week])
  expect(latestWindows([recent, old])).toEqual([recent])
})
