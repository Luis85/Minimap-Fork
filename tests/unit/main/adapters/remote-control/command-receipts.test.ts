import { expect, it, vi } from 'vitest'
import { commandReceipts } from '@src/main/adapters/remote-control/command-receipts'
import { deferred } from '@tests/support/deferred'

it('trennt die Geräte und verdrängt nur abgeschlossene Aufträge', async () => {
  const receive = commandReceipts()
  const done = deferred<{ value: true }>()
  const deliver = vi.fn(() => done.promise)
  const order = ['session', 1, 'Weiter']
  const first = receive('eins', 'id', order, deliver)
  expect(receive('zwei', 'id', order)).toBe('unknown')
  expect(receive('eins', 'id', order, deliver)).toBeUndefined()
  expect(deliver).toHaveBeenCalledOnce()
  for (let n = 0; n < 512; n++) await receive('zwei', String(n), order, async () => ({ value: true }))
  expect(receive('zwei', '0', order)).toBe('unknown')
  expect(receive('eins', 'id', order)).toBeUndefined()
  done.resolve({ value: true })
  expect(await first).toEqual({ value: true })
  expect(receive('eins', 'id', order)).toEqual({ value: true })
})

it('lässt eine späte Antwort die Verfallsmeldung nicht überschreiben', async () => {
  const receive = commandReceipts()
  const order = ['session', 1, 'Weiter']
  const result = await receive('eins', 'id', order, async (expired) => {
    expired()
    throw Error()
  })
  expect(result).toBe('expired')
  expect(receive('eins', 'id', order)).toBe('expired')
})
