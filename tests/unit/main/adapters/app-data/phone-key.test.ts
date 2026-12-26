import { expect, it } from 'vitest'
import { jsonPhoneKey } from '@src/main/adapters/app-data/phone-key'
import { APP_FILES } from '@src/main/ports/app-data'
import { failingAppData, memoryAppData } from '@tests/fakes/app-data'

it('bleibt über den Neustart derselbe und ist auf jedem Rechner ein anderer', () => {
  const { appData } = memoryAppData()
  const key = jsonPhoneKey(appData).read()
  expect(key).toMatch(/^[0-9a-f]{64}$/)
  expect(jsonPhoneKey(appData).read()).toBe(key)
  expect(jsonPhoneKey(memoryAppData().appData).read()).not.toBe(key)
})

it('ersetzt einen unbrauchbaren und bleibt ohne Speichern bis zum Ende der App derselbe', () => {
  const broken = memoryAppData({ [APP_FILES.remoteIds]: { key: '' } })
  expect(jsonPhoneKey(broken.appData).read()).toMatch(/^[0-9a-f]{64}$/)
  const unsaved = jsonPhoneKey(failingAppData({ write: 'io' }))
  expect(unsaved.read()).toBe(unsaved.read())
})
