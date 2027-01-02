/** Favorit, Gelesen, Gruppe und Reihenfolge in einer Datei; die vier von vorher gehen einmal hinein (remote-control/382). */
import { describe, expect, it } from 'vitest'
import { jsonChatList } from '@src/main/adapters/app-data/chat-list'
import { APP_FILES, type AppData, type AppFile } from '@src/main/ports/app-data'
import { identityOf } from '@src/shared/remote/rows'
import { failingAppData, memoryAppData } from '@tests/fakes/app-data'
import { sid } from '@tests/fakes/session-id'

const [A, B] = [sid('a'), sid('b')]
const row = (id: typeof A) => identityOf({ kind: 'native', id })
const terminal = identityOf({ kind: 'terminal', id: A })
const themes = { id: 'g', name: 'Themen' }
const OLD = {
  [APP_FILES.sessionFavorites]: { [row(A)]: true, [terminal]: true, [row(B)]: 'ja' },
  [APP_FILES.chatReads]: { since: 50, [A]: 7, [B]: 'sieben' },
  [APP_FILES.chatGroups]: { groups: { g: 'Themen', h: 3 }, sessions: { [row(A)]: 'g', [row(B)]: 'h' } },
  [APP_FILES.chatOrder]: { order: [row(B), 7, row(A), row(B)] }
}
const shown = (data: Pick<AppData, 'read' | 'update'>, now = 900) => {
  const { sessionFavorites, chatReads, chatGroups, chatOrder } = jsonChatList(data, () => now)
  const rows = [row(A), row(B), terminal]
  return {
    favorites: rows.filter((one) => sessionFavorites.has(one)),
    reads: [chatReads.since(), chatReads.of(A), chatReads.of(B)],
    groups: chatGroups.list(),
    grouped: rows.map((one) => chatGroups.of(one)),
    order: chatOrder.list()
  }
}
const TAKEN = {
  favorites: [row(A), terminal],
  reads: [50, 7, undefined],
  groups: [themes],
  grouped: ['g', undefined, undefined],
  order: [row(B), row(A)]
}
const EMPTY = {
  favorites: [],
  reads: [900, undefined, undefined],
  groups: [],
  grouped: [undefined, undefined, undefined],
  order: []
}

it('behält alles über den Neustart, und was man zurücknimmt, ist weg', () => {
  const { appData, files } = memoryAppData()
  const list = jsonChatList(appData, () => 50)
  const done = [
    list.sessionFavorites.mark(row(A), true),
    list.sessionFavorites.mark(row(B), true),
    list.sessionFavorites.mark(row(B), false),
    list.sessionFavorites.mark(terminal, true),
    list.chatReads.mark(A, 7),
    list.chatGroups.save({ groups: [themes], put: { sessions: [row(A), row(B)], group: 'g' } }),
    list.chatGroups.save({ put: { sessions: [row(B)], group: undefined } }),
    list.chatOrder.save([row(B), row(A)])
  ]
  expect(new Set(done)).toEqual(new Set([true]))
  expect(shown(appData)).toEqual(TAKEN)
  // Eine Form: Angaben zur Datei oben, je Session ein Eintrag darunter; ohne Angabe keiner.
  expect(files.get(APP_FILES.chatList)).toEqual({
    ...{ format: 1, since: 50, groups: { g: 'Themen' }, order: [row(B), row(A)] },
    sessions: { [row(A)]: { favorite: true, group: 'g', read: 7 }, [terminal]: { favorite: true } }
  })
})

it('behält den Agenten je Session über den Neustart, bis er gelöst oder die Session gelöscht ist', () => {
  const { appData } = memoryAppData()
  const { sessionAgents, sessionFavorites } = jsonChatList(appData)
  sessionFavorites.mark(terminal, true)
  expect(sessionAgents.assign([row(A), row(B), terminal], 'agent:design')).toBe(true)
  const again = jsonChatList(appData)
  expect([row(A), row(B), terminal].map(again.sessionAgents.of)).toEqual(Array(3).fill('agent:design'))
  again.sessionAgents.assign([row(B), terminal], undefined)
  expect([row(A), row(B), terminal].map(again.sessionAgents.of)).toEqual(['agent:design', undefined, undefined])
  expect(again.sessionFavorites.has(terminal)).toBe(true)
  again.forget(new Set([row(A)]))
  expect(jsonChatList(appData).sessionAgents.of(row(A))).toBeUndefined()
})

it('nimmt mit einer Gruppe auch ihre Zuordnungen weg, auch wenn sie später wiederkommt', () => {
  const { appData } = memoryAppData()
  const { chatGroups } = jsonChatList(appData)
  chatGroups.save({ groups: [themes], put: { sessions: [row(A)], group: 'g' } })
  chatGroups.save({ groups: [] })
  chatGroups.save({ groups: [themes] })
  expect([chatGroups.of(row(A)), jsonChatList(appData).chatGroups.of(row(A))]).toEqual([undefined, undefined])
  expect(chatGroups.save({ put: { sessions: [row(A)], group: 'constructor' } })).toBe(true)
  expect(chatGroups.of(row(A))).toBeUndefined()
})

describe('Die vier Dateien von vorher', () => {
  it('gehen einmal hinein und bleiben unverändert liegen', () => {
    const { appData, files } = memoryAppData(OLD)
    expect(shown(appData)).toEqual(TAKEN)
    for (const [file, content] of Object.entries(OLD)) expect(files.get(file as AppFile)).toEqual(content)
    // Danach gilt nur noch die neue.
    files.set(APP_FILES.sessionFavorites, {})
    expect(shown(appData)).toEqual(TAKEN)
  })

  it.each(Object.keys(OLD) as AppFile[])('ist %s kaputt, kommen die anderen drei', (broken) => {
    const { appData } = memoryAppData(OLD)
    const read: AppData['read'] = (file) => (file === broken ? { ok: false, reason: 'corrupt' } : appData.read(file))
    const taken = shown({ ...appData, read })
    const lost = (Object.keys(TAKEN) as (keyof typeof TAKEN)[]).filter(
      (name) => JSON.stringify(taken[name]) !== JSON.stringify(TAKEN[name])
    )
    expect(lost).toEqual(broken === APP_FILES.chatGroups ? ['groups', 'grouped'] : [expect.any(String)])
  })

  it.each(Object.keys(OLD) as AppFile[])('ist %s gerade nicht zu lesen, übernimmt es der nächste Versuch', (busy) => {
    const { appData, files } = memoryAppData(OLD)
    let isBusy = true
    const data: AppData = {
      ...appData,
      read: (file) => (isBusy && file === busy ? { ok: false, reason: 'io' } : appData.read(file))
    }
    const list = jsonChatList(data, () => 900)
    expect(list.sessionFavorites.mark(row(B), true)).toBe(false)
    expect(shown(data)).toEqual(EMPTY)
    expect(files.has(APP_FILES.chatList)).toBe(false)
    isBusy = false
    expect(list.sessionFavorites.has(row(A))).toBe(true)
    expect(shown(data)).toEqual(TAKEN)
  })
})

it('nimmt je Session nur gültige Angaben, und eine kaputte kostet nicht die anderen', () => {
  const content = {
    ...{ format: 1, since: 'gestern', groups: { g: 'Themen', h: 3 }, order: 'a', spaeter: { bleibt: true } },
    sessions: { [row(A)]: { favorite: 'ja', group: 'g', read: 7, neu: 1 }, [row(B)]: 5 }
  }
  const { appData, files } = memoryAppData({ [APP_FILES.chatList]: content })
  expect(shown(appData)).toEqual({
    ...EMPTY,
    reads: [900, 7, undefined],
    groups: [themes],
    grouped: ['g', undefined, undefined]
  })
  // Was eine neuere Fassung ergänzte, bleibt.
  expect(jsonChatList(appData).chatReads.mark(A, 8)).toBe(true)
  expect(files.get(APP_FILES.chatList)).toMatchObject({
    spaeter: { bleibt: true },
    sessions: { [row(A)]: { group: 'g', read: 8, neu: 1 } }
  })
})

it('überschreibt weder eine neuere Form noch eine Datei, die sich gerade nicht lesen lässt', () => {
  const newer = { format: 2, sessions: {} }
  const { appData, files } = memoryAppData({ ...OLD, [APP_FILES.chatList]: newer })
  expect(shown(appData)).toEqual(EMPTY)
  expect(jsonChatList(appData).chatOrder.save([row(A)])).toBe(false)
  expect(files.get(APP_FILES.chatList)).toEqual(newer)
  const unread = jsonChatList(failingAppData({ read: 'io' }), () => 900)
  expect([unread.chatReads.mark(A, 1), unread.forget(new Set([row(A)]))]).toEqual([false, false])
})

it('nimmt statt einer kaputten Datei die vier von vorher und sagt es', () => {
  const { appData } = memoryAppData(OLD)
  const read: AppData['read'] = (file) =>
    file === APP_FILES.chatList ? { ok: false, reason: 'corrupt' } : appData.read(file)
  expect(shown({ ...appData, read })).toEqual(TAKEN)
  const list = jsonChatList({ ...appData, read }, () => 900)
  expect(list.wasBroken()).toBe(true)
  expect(list.chatReads.mark(A, 8)).toBe(true)
  // Danach steht sie wieder heil da.
  expect(jsonChatList(appData).wasBroken()).toBe(false)
  expect(jsonChatList(appData).chatReads.of(A)).toBe(8)
})

it('sagt, wenn es sich nicht speichern lässt, und behält den alten Stand', () => {
  const list = jsonChatList(failingAppData({ write: 'io' }), () => 50)
  expect([
    list.sessionFavorites.mark(row(A), true),
    list.chatReads.mark(A, 7),
    list.chatGroups.save({ groups: [themes] }),
    list.chatOrder.save([row(A)])
  ]).toEqual([false, false, false, false])
  expect([list.sessionFavorites.has(row(A)), list.chatReads.of(A)]).toEqual([false, undefined])
  expect([list.chatGroups.list(), list.chatOrder.list(), list.chatReads.since()]).toEqual([[], [], 50])
})
