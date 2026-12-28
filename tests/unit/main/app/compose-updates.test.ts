import { expect, it, vi } from 'vitest'
import { compose } from '@src/main/app/compose'
import { fakeUpdater } from '@tests/fakes/updater'
import { fakeShell, parts, settle, started, useComposeFolder } from './compose-fakes'
import { serve } from './serve-core.testutil'

useComposeFolder()

function packaged() {
  const host = fakeShell()
  host.spy.info.mockReturnValue({ ...host.spy.info(), packaged: true })
  return host
}

it('erzeugt selbst im installierten Paket für minimap serve keinen Updater', async () => {
  const updater = vi.fn(fakeUpdater)
  const { app } = serve({ updater }, packaged())
  try {
    await settle()
    expect(updater).not.toHaveBeenCalled()
  } finally {
    app.dispose()
  }
})

it.each(['will-quit', 'session-end'] as const)('Installation bei %s im echten Ablauf der App', async (event) => {
  const { shell, emit, registered } = packaged()
  const updater = fakeUpdater()
  updater.install.mockImplementation(async () => {
    if (registered().ipc) started.order.push('installation')
    return { value: true }
  })
  const app = compose({ ...parts('win32'), updater: () => updater }, shell)
  try {
    await settle()
    expect(updater.download).toHaveBeenCalledOnce()
    const quit = { preventDefault: vi.fn() }
    if (event === 'will-quit') emit('before-quit', quit)
    if (event === 'session-end') emit(event)
    else emit(event, quit)
    await settle()
    expect(registered().ipc).toBe(0)
    if (event === 'session-end') expect(updater.install).not.toHaveBeenCalled()
    else {
      expect(updater.install).toHaveBeenCalledWith(false, expect.any(Function))
      expect(started.order.slice(-2)).toEqual(['installation', 'pty.ende'])
    }
  } finally {
    app.dispose()
  }
})
