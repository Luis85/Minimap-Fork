// Favoriten vom Handy (remote-control/96).
import { expect, it, vi } from 'vitest'
import { pairedDevice } from '../adapters/remote-control/paired-device'
import { computer, inTerminal, route } from './computer'

it('markiert auch, wo das Handy nur liest, meldet es den anderen Geräten und nimmt es zurück', async () => {
  const { chat, rows, windows, other } = await computer()
  rows.push(inTerminal('a', { location: 'terminal' }))
  windows.splice(windows.indexOf(other), 1)
  const phone = await route(chat)
  const { id } = (await phone.rows()).find((row) => row.closed)!
  const changed = vi.fn()
  const watching = chat.watch('', changed)
  expect(await phone.post('/action', { id, decision: 'favorite', on: true })).toBe(204)
  expect(changed).toHaveBeenCalledOnce()
  expect((await phone.rows()).filter((row) => row.favorite).map((row) => row.id)).toEqual([id])
  watching.dispose()
  expect(await phone.post('/action', { id, decision: 'favorite', on: false })).toBe(204)
  expect(changed).toHaveBeenCalledOnce()
  expect((await phone.rows()).some((row) => row.favorite)).toBe(false)
})

it('nimmt nichts an ohne das Recht, für eine unbekannte Session oder wenn es sich nicht speichern lässt', async () => {
  const { chat, sources } = await computer()
  const [row] = await chat.list()
  const mark = { id: row!.id, decision: 'favorite', on: true } as const
  const reader = await pairedDevice(chat, [], { control: false, start: true })
  expect((await reader.call('/action', mark)).status).toBe(403)
  expect(await chat.act({ ...mark, id: crypto.randomUUID() }, () => true)).toEqual({ reason: 'gone' })
  sources.favorites.mark = () => false
  expect(await chat.act(mark, () => true)).toEqual({ reason: 'failed' })
  expect((await chat.list()).some(({ favorite }) => favorite)).toBe(false)
})
