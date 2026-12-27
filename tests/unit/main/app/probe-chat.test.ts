import { expect, it, vi } from 'vitest'
import { probeChat } from '@src/main/app/probe-chat'
import { remoteText } from '@src/shared/i18n/remote'

const t = remoteText('de')
async function probe() {
  const { chat, devices, received } = await probeChat(() => true, t)
  const paired = await devices.pair('Telefon')
  if ('reason' in paired) throw new Error('Kopplung fehlgeschlagen')
  const phone = chat.withToken(paired.token)
  const [row] = await phone.list()
  if (!row) throw new Error('Testchat fehlt')
  return { chat, devices, received, phone, id: row.id }
}

it('Die Paketprobe stellt der gekoppelten Seite einen Testchat samt Änderungen bereit', async () => {
  const { phone, id, received } = await probe()
  expect(await phone.read(id)).toMatchObject({
    sequence: 0,
    history: { entries: [{ text: t.test }, { text: t.connected }] },
    control: false
  })
  expect(await phone.starts.projects()).toEqual([])
  expect(await phone.pulls.list()).toEqual({ rows: [], branches: [], projects: [] })
  const changed = vi.fn()
  const watch = phone.watch(id, changed)
  try {
    await vi.waitFor(() => expect(changed).toHaveBeenCalledOnce())
    expect(await phone.send(id, 'Hallo', 0)).toEqual({ value: true })
    await vi.waitFor(() => expect(changed).toHaveBeenCalledTimes(2))
    expect(received()).toBe(true)
    expect(await phone.send(id, 'Später', 0)).toEqual({ reason: 'changed' })
    expect(await phone.read(id)).toMatchObject({
      sequence: 1,
      history: { entries: [{ text: 'Hallo' }, { text: t.received }] }
    })
  } finally {
    watch.dispose()
  }
})

it('Ohne Kopplung, bei Trennung und nach Widerruf bleibt der Testchat gesperrt', async () => {
  const { chat, phone, devices, id, received } = await probe()
  await expect(chat.list()).rejects.toThrow('unavailable')
  expect(await chat.withToken('fremd').read(id)).toBeUndefined()
  expect(await phone.send(id, 'Abgebrochen', 0, () => false)).toEqual({ reason: 'gone' })
  await devices.revokeAll()
  await expect(phone.list()).rejects.toThrow('unavailable')
  expect(await phone.read(id)).toBeUndefined()
  expect(await phone.send(id, 'Zu spät', 0)).toEqual({ reason: 'gone' })
  expect(received()).toBe(false)
})
