import { expect, it } from 'vitest'
import { jsonSessionFavorites } from '@src/main/adapters/app-data/session-favorites'
import { APP_FILES } from '@src/main/ports/app-data'
import { failingAppData, memoryAppData } from '@tests/fakes/app-data'

it('behält Favoriten über den Neustart und vergisst, was man zurücknimmt', () => {
  const { appData } = memoryAppData()
  const favorites = jsonSessionFavorites(appData)
  expect(favorites.has('a')).toBe(false)
  expect(favorites.mark('a', true) && favorites.mark('b', true) && favorites.mark('b', false)).toBe(true)
  const again = jsonSessionFavorites(appData)
  expect([again.has('a'), again.has('b')]).toEqual([true, false])
})

it('nimmt nur gültige Einträge und meldet, was sich nicht speichern lässt', () => {
  const stored = memoryAppData({ [APP_FILES.sessionFavorites]: { a: true, b: 'ja' } })
  const read = jsonSessionFavorites(stored.appData)
  expect([read.has('a'), read.has('b')]).toEqual([true, false])
  const broken = jsonSessionFavorites(failingAppData({ write: 'io' }))
  expect(broken.mark('a', true)).toBe(false)
  expect(broken.has('a')).toBe(false)
})
