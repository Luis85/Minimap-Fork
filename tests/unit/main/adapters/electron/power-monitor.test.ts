/** Linux: Erst das zweite Abonnement aktiviert shutdown in Electron 45.7.0 (agenten-zugriff/67). */
import { expect, it, vi } from 'vitest'
import { electronAppShell } from '@src/main/adapters/electron/app-shell'
import { app, powerMonitor, BaseWindow } from 'electron'
vi.mock('electron', async () => {
  const { EventEmitter } = await import('node:events')
  class Receiver extends EventEmitter {
    static instances: Receiver[] = []
    readonly options: object
    constructor(options: object) {
      super()
      this.options = options
      Receiver.instances.push(this)
    }
    destroy() {
      this.emit('closed')
    }
    static getAllWindows() {
      return this.instances
    }
  }
  return {
    app: Object.assign(new EventEmitter(), { isReady: () => true }),
    ipcMain: {},
    powerMonitor: new EventEmitter(),
    BaseWindow: Receiver,
    BrowserWindow: { getAllWindows: () => [] }
  }
})

it('empfängt das Herunterfahren auch beim ersten Gebrauch des Monitors', () => {
  const monitor: NodeJS.EventEmitter = powerMonitor
  let armed = false
  monitor.on('newListener', (name: string) => {
    if (name === 'shutdown') armed = monitor.listenerCount('suspend') > 0
  })
  const end = vi.fn()
  const watch = electronAppShell.watchSessionEnd!('linux', end)
  const event = { preventDefault: vi.fn() }
  if (armed) monitor.emit('shutdown', event)
  expect(end).toHaveBeenCalledExactlyOnceWith(event)
  watch.dispose()
  expect(monitor.listenerCount('shutdown')).toBe(0)
  expect(monitor.listenerCount('suspend')).toBe(0)
})

it('Windows erhält session-end auch ohne Browserfenster und gibt den Empfänger wieder frei', () => {
  const end = vi.fn()
  const watch = electronAppShell.watchSessionEnd!('win32', end)
  const [receiver] = BaseWindow.getAllWindows()
  expect(receiver).toMatchObject({ options: { show: false, skipTaskbar: true, focusable: false } })
  receiver!.emit('session-end', {})
  expect(end).toHaveBeenCalledExactlyOnceWith()
  const destroy = vi.spyOn(receiver!, 'destroy')
  app.emit('browser-window-created')
  expect(destroy).toHaveBeenCalledOnce()
  app.emit('window-all-closed')
  expect(BaseWindow.getAllWindows()).toHaveLength(2)
  watch.dispose()
  expect(app.listenerCount('window-all-closed')).toBe(0)
})

it('meldet beim Beenden bereits die Anfrage zur Abmeldung ohne auf session-end zu warten', () => {
  const query = vi.fn()
  const end = vi.fn()
  const watch = electronAppShell.watchSessionEnd!('win32', end, query)
  BaseWindow.getAllWindows().at(-1)!.emit('query-session-end', {})
  watch.dispose()
  expect(query).toHaveBeenCalledOnce()
  expect(end).not.toHaveBeenCalled()
})
