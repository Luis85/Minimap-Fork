import { expect, it } from 'vitest'
import { jsonChatGroups } from '@src/main/adapters/app-data/chat-groups'
import { APP_FILES } from '@src/main/ports/app-data'
import { failingAppData, memoryAppData } from '@tests/fakes/app-data'

const themes = { id: 'g', name: 'Themen' }

it('behält Gruppen und Zuordnung über den Neustart, auch eine leere Gruppe', () => {
  const { appData } = memoryAppData()
  const groups = jsonChatGroups(appData)
  const empty = { id: 'h', name: 'Leer' }
  expect(groups.save({ groups: [themes, empty], put: { sessions: ['a', 'b'], group: 'g' } })).toBe(true)
  expect(groups.save({ put: { sessions: ['b'], group: undefined } })).toBe(true)
  const again = jsonChatGroups(appData)
  expect(again.list()).toEqual([themes, empty])
  expect([again.of('a'), again.of('b')]).toEqual(['g', undefined])
})

it('nimmt mit einer Gruppe auch ihre Zuordnungen weg', () => {
  const { appData } = memoryAppData()
  const groups = jsonChatGroups(appData)
  groups.save({ groups: [themes], put: { sessions: ['a'], group: 'g' } })
  groups.save({ groups: [] })
  expect([groups.of('a'), jsonChatGroups(appData).of('a')]).toEqual([undefined, undefined])
})

it('nimmt nur gültige Einträge und meldet, was sich nicht speichern lässt', () => {
  const content = { groups: { g: 'Themen', h: 3 }, sessions: { a: 'g', b: 'h', c: 'fort' } }
  const read = jsonChatGroups(memoryAppData({ [APP_FILES.chatGroups]: content }).appData)
  expect(read.list()).toEqual([themes])
  expect([read.of('a'), read.of('b'), read.of('c')]).toEqual(['g', undefined, undefined])
  const broken = jsonChatGroups(failingAppData({ write: 'io' }))
  expect(broken.save({ groups: [themes] })).toBe(false)
  expect(broken.list()).toEqual([])
})
