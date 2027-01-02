/** Eine Antwort vom Handy löst nur aus, was das Gerät selbst dürfte (remote-control/432), auch wenn sich etwas nicht lesen lässt. */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { eventIdFrom } from '@src/shared/interactions/ids'
import type { RemoteAnswer } from '@src/shared/remote/question'
import { directDevice } from '@tests/unit/main/adapters/remote-control/paired-device'
import { app, disk, stopAll, woke, type Disk } from './answered-chats'

afterEach(stopAll)

describe('Vom Handy beantwortet', () => {
  async function answered(place: Disk = disk()) {
    const running = await app(place, { isShared: true })
    const { sessionId, start } = await running.open('Los')
    await start()
    const id = await running.ask(sessionId)
    const chat = await directDevice(running.host.mock.calls[0]![0], place.stock)
    const row = (await chat.list()).find(({ kind }) => kind === 'native')!
    const reply = await chat.answer({
      ...{ session: row.id, question: id },
      answer: { version: 1, eventId: eventIdFrom('handy')!, action: 'option', optionId: 'blau' }
    } as RemoteAnswer)
    expect(reply).toMatchObject({ taken: true })
    const device = place.stock.devices.list()[0]!.id
    const rights = (control: boolean, more = true) => place.stock.devices.setRights(device, { control, start: more })
    const finish = async () => {
      running.runs[0]!.finish('Ich habe gefragt.')
      await running.settled()
    }
    return { ...running, running, id, device, rights, finish }
  }

  it('geht der Chat ebenso von selbst weiter', async () => {
    const { running, finish } = await answered()
    await finish()
    await vi.waitFor(() => expect(woke(running)).toHaveLength(1))
  })

  it('löst ein Gerät ohne das Recht nichts mehr aus; bekommt es das Recht zurück, geht sie hinaus', async () => {
    const { running, id, rights, finish } = await answered()
    await rights(false)
    await finish()
    await vi.waitFor(() => expect(running.holds.of(id)).toBe('right'))
    expect(woke(running)).toEqual([])
    await rights(true)
    await vi.waitFor(() => expect(woke(running)).toHaveLength(1))
  })

  it('löst ein entferntes Gerät nichts mehr aus, auch nicht nach einem Neustart', async () => {
    const place = disk()
    const { running, device, stop } = await answered(place)
    stop()
    running.runs[0]!.finish('Ich habe gefragt.')
    await running.settled()
    await place.stock.devices.revoke(device)
    const after = await app(place, { isShared: true })
    await vi.waitFor(() => expect(after.holds.of('frage-1')).toBe('right'))
    expect(after.runs).toEqual([])
  })

  it.each([
    ['die Aufträge', (place: Disk) => vi.spyOn(place.store, 'pending').mockReturnValue({ reason: 'unavailable' })],
    ['die Herkunft', (place: Disk) => vi.spyOn(place.senders, 'read').mockReturnValue({ ok: false, reason: 'io' })]
  ])('lassen sich %s nicht lesen, löst ein entferntes Gerät auch danach nichts aus', async (_name, unreadable) => {
    const place = disk()
    const { running, device, stop } = await answered(place)
    stop()
    running.runs[0]!.finish('Ich habe gefragt.')
    await running.settled()
    await place.stock.devices.revoke(device)
    const broken = unreadable(place)
    const after = await app(place, { isShared: true })
    await after.settled()
    expect(after.runs).toEqual([])
    broken.mockRestore()
    after.publish('interactions.changed')
    await vi.waitFor(() => expect(after.holds.of('frage-1')).toBe('right'))
    expect(after.runs).toEqual([])
  })

  it('gilt sie nach einer kaputten Datei nicht als vom Rechner', async () => {
    const place = disk()
    const { running, device, stop } = await answered(place)
    stop()
    running.runs[0]!.finish('Ich habe gefragt.')
    await running.settled()
    await place.stock.devices.revoke(device)
    vi.spyOn(place.senders, 'read').mockReturnValue({ ok: false, reason: 'corrupt' })
    const after = await app(place, { isShared: true })
    await vi.waitFor(() => expect(after.holds.of('frage-1')).toBe('unread'))
    expect(after.runs).toEqual([])
  })

  it('wartet sie, solange Remote Control aus ist', async () => {
    const { running, id, finish } = await answered()
    await running.shares.change({ enabled: false })
    await finish()
    await vi.waitFor(() => expect(running.holds.of(id)).toBe('paused'))
    expect(woke(running)).toEqual([])
    await running.shares.change({ enabled: true })
    await vi.waitFor(() => expect(woke(running)).toHaveLength(1))
  })
})
