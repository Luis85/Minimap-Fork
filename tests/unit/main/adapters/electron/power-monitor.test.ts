/** Linux: Erst das zweite Abonnement aktiviert shutdown in Electron 45.7.0 (agenten-zugriff/67). */
import { EventEmitter } from 'node:events'
import { expect, it, vi } from 'vitest'
import { watchShutdown } from '@src/main/adapters/electron/app-shell'
vi.mock('electron', () => ({ app: {}, ipcMain: {}, powerMonitor: {} }))

it('empfängt das Herunterfahren auch beim ersten Gebrauch des Monitors', () => {
  const monitor = new EventEmitter()
  let armed = false
  monitor.on('newListener', (name: string) => {
    if (name === 'shutdown') armed = monitor.listenerCount('suspend') > 0
  })
  const end = vi.fn()
  const watch = watchShutdown(monitor, end)
  const event = { preventDefault: vi.fn() }
  if (armed) monitor.emit('shutdown', event)
  expect(end).toHaveBeenCalledExactlyOnceWith(event)
  watch.dispose()
  expect(monitor.listenerCount('shutdown')).toBe(0)
  expect(monitor.listenerCount('suspend')).toBe(0)
})
