/**
 * Ereignisse aus Minimaps Datenordner (agenten-zugriff/65, M2-71): Folge, Cursor und Nachlesen bleiben richtig, der
 * Besitzer bekommt alles, und ein Agent liest auch über `events_since` nichts daraus. Dass kein Ereignis des Katalogs
 * etwas verrät, zeigt die Probe in `entries.platform.test.ts`.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { closedEvents } from '@src/main/data-folder'
import { connectExtensionEvents } from '@src/main/ipc/routes/extension-events'
import { liveEvents } from '@src/main/page/event-sink'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import { RECIPIENT, type DataFolder } from '@src/main/ports/data-folder'
import type { CoreEvent } from '@src/shared/contract/events'
import { fakeConnection } from '@tests/fakes/connection'
import { memoryJournal } from '@tests/fakes/event-journal'
import { eventsOver } from '@tests/files/data-folder-events'
import { dataFolderWorld, SECRET_NAME, SECRET_TEXT, type DataFolderWorld } from '@tests/files/data-folder-world'

let world: DataFolderWorld
beforeEach(async () => {
  world = await dataFolderWorld('above', { [`ablage/${SECRET_NAME}.md`]: SECRET_TEXT }, { beside: { 'src/a.ts': 'a' } })
})
afterEach(() => world.dispose())

const changed = (folder: string) => ({ name: 'files.changed', payload: { environment: world.environment, folder } })
const ids = (events: readonly CoreEvent[]) => events.map(({ id }) => id)

describe('Ereignisse für den Haupt-Teil einer Erweiterung', () => {
  it('live: ohne die gesperrten, in der Folge des Sinks; das Fenster bekommt alle', async () => {
    const stream = eventsOver(world)
    await stream.subscribe('host')
    await stream.subscribe('window')
    for (const folder of ['src', world.entry('ablage'), '', 'src', world.entry('ablage')])
      stream.publish(changed(folder))
    expect(ids(await stream.received('host'))).toEqual(['b1:1', 'b1:3', 'b1:4'])
    expect(ids(await stream.received('window')).slice(0, 5)).toEqual(['b1:1', 'b1:2', 'b1:3', 'b1:4', 'b1:5'])
  })

  it('nachgelesen: ohne die gesperrten; ein Cursor auf ein ausgelassenes gilt weiter', async () => {
    const stream = eventsOver(world)
    for (const folder of ['src', world.entry('ablage'), 'src']) stream.publish(changed(folder))
    const page = await stream.since('host', 'b1:1')
    expect('events' in page && [ids(page.events), page.more]).toEqual([['b1:3'], false])
    const after = await stream.since('host', 'b1:2')
    expect('events' in after && ids(after.events)).toEqual(['b1:3'])
    const all = await stream.since('window', 'b1:1')
    expect('events' in all && ids(all.events)).toEqual(['b1:2', 'b1:3'])
    expect(await stream.since('host', 'b1:9')).toEqual({ reason: 'expired' })
  })
})

describe('events_since für einen Agenten', () => {
  it('liest nichts aus dem Datenordner', async () => {
    const journal = memoryJournal()
    let read: ((cursor: undefined, keep: () => boolean) => ReturnType<typeof journal.since>) | undefined
    connectExtensionEvents(
      {
        eventJournal: journal,
        files: world.files,
        extensionToolAnswers: { connectEvents: (given) => void (read = given as typeof read) }
      },
      () => true
    )
    for (const [index, folder] of ['src', world.entry('ablage')].entries())
      journal.deliver({ ...changed(folder), id: `b1:${index + 1}` as never, at: 1 })
    const page = await read!(undefined, () => true)
    expect('events' in page && ids(page.events)).toEqual(['b1:1'])
  })
})

describe('Die Frage und der Strom', () => {
  it('fragt je Pfad einmal, und ein Ereignis ohne Einordnung ist zu', async () => {
    const closed = vi.fn<DataFolder['closed']>(async () => false)
    const ask = closedEvents({ closed } as unknown as DataFolder, RECIPIENT)
    const event = { ...changed('src'), id: 'b1:1', at: 1 } as unknown as CoreEvent
    expect([await ask(event), await ask(event)]).toEqual([false, false])
    // Umgebung und Ordner, je mit und ohne den Verweis am Ende.
    expect(closed).toHaveBeenCalledTimes(4)
    expect(await ask({ ...event, name: 'neu.ohne-katalog' })).toBe(true)
  })

  it('scheitert die Frage, bleibt nur dieses Ereignis weg; nach dem Trennen kommt nichts mehr', async () => {
    const scopes = createConnectionScopes(() => {})
    const live = liveEvents(scopes.scopeOf, 1)
    const connection = fakeConnection('extension-host-1', 'extension-host')
    const visible = async ({ id }: CoreEvent) => {
      if (id === 'b1:1') throw new Error('kaputt')
      return true
    }
    live.subscribe(connection, ['files.changed'], undefined, visible)
    for (const id of ['b1:1', 'b1:2', 'b1:3', 'b1:4']) live.deliver({ ...changed('src'), id: id as never, at: 1 })
    await vi.waitFor(() => expect(connection.disconnect).toHaveBeenCalledWith('slow-consumer'))
    await new Promise((done) => setTimeout(done, 0))
    expect(connection.send.mock.calls.map(([, event]) => (event as CoreEvent).id)).toEqual(['b1:2'])
    expect(live.count()).toBe(0)
  })
})
