// Messwerte zur Tastatur am Server (remote-control/219): Er nimmt nur Zahlen an.
import { afterEach, expect, it, vi } from 'vitest'
import type { RemoteChat } from '@src/main/ports/remote-control'
import { MOTION_FIELDS } from '@src/shared/remote/motion'
import { fakeRemoteChat } from '@tests/fakes/remote-chat'
import { pairedDevice } from './paired-device'

const cleanups: (() => unknown)[] = []
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup()
})
const motion = {
  ...{ cause: 'opens', installed: true, still: false, width: 390, screen: 844 },
  frames: [MOTION_FIELDS.map(() => 1)],
  reports: [{ at: 12, kind: 'resize' }]
}

it('gibt Zahlen weiter und nimmt nichts anderes an', async () => {
  const measured = vi.fn<RemoteChat['measured']>(() => true)
  const { call } = await pairedDevice(fakeRemoteChat({ measured }), cleanups)
  expect((await call('/motion', motion)).status).toBe(204)
  expect(measured).toHaveBeenCalledExactlyOnceWith(motion)
  expect((await call('/motion', { ...motion, text: 'Inhalt' })).status).toBe(400)
  expect((await call('/motion', { ...motion, frames: [['Inhalt']] })).status).toBe(400)
  expect((await call('/motion', { ...motion, frames: [[1]] })).status).toBe(400)
  measured.mockReturnValue(false)
  expect((await call('/motion', motion)).status).toBe(429)
  expect(measured).toHaveBeenCalledTimes(2)
})
