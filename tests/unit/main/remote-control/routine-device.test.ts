import { it, expect, vi } from 'vitest'
import { pairedDevice } from '../adapters/remote-control/paired-device'
import { shared, root } from './computer'

it('erreicht Routinen über das Gerätetor nur mit beiden Rechten', async () => {
  const order = vi.fn(() => ({ rows: [] }))
  const { chat } = await shared({ sources: { routines: { order, onChanged: () => ({ dispose() {} }), dispose() {} } } })
  const project = (await chat.starts.projects()).find((item) => item.name === 'A')!.id
  const input = { project, action: { kind: 'list' } }
  const denied = await pairedDevice(chat, [], { start: true, control: false })
  expect((await denied.call('/routines', input)).status).toBe(403)
  expect(order).not.toHaveBeenCalled()
  const withoutStart = await pairedDevice(chat, [], { start: false, control: true })
  expect((await withoutStart.call('/routines', input)).status).toBe(403)
  expect(order).not.toHaveBeenCalled()
  const allowed = await pairedDevice(chat, [], { start: true, control: true })
  const reply = await allowed.call('/routines', input)
  expect(reply.status).toBe(200)
  expect(JSON.parse(reply.data)).toEqual({ rows: [] })
  expect(order).toHaveBeenCalledWith(root, input.action)
})
