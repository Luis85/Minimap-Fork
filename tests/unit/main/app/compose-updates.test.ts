import { expect, it, vi } from 'vitest'
import { compose } from '@src/main/app/compose'
import { fakeUpdater } from '@tests/fakes/updater'
import { fakeShell, parts, settle, started, useComposeFolder } from './compose-fakes'
import { serve } from './serve-core.testutil'

useComposeFolder()

function packaged() {
  const host = fakeShell()
  host.spy.info.mockReturnValue({ ...host.spy.info(), packaged: true })
  host.shell.watchSessionEnd = () => ({ dispose: vi.fn() })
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

it.each([undefined, '/apps/Neu.AppImage'])(
  'meldet den Installationsfehler und berücksichtigt die Ersatzdatei %s',
  async (replacement) => {
    const { shell, spy, emit, invoke } = packaged()
    const updater = fakeUpdater()
    updater.install.mockResolvedValue({ reason: 'checksum' })
    const given = parts(replacement ? 'linux' : 'win32')
    const recoverUpdate = vi.fn()
    const app = compose(
      { ...given, updater: () => ({ ...updater, replacementImage: () => replacement }), recoverUpdate },
      shell
    )
    try {
      await settle()
      await invoke('updates.restart', { id: 1, pageId: 1 })
      expect(spy.quit).toHaveBeenCalledOnce()
      const quit = { preventDefault: vi.fn() }
      emit('before-quit', quit)
      emit('will-quit', quit)
      await settle()
      expect(recoverUpdate).toHaveBeenCalledExactlyOnceWith(replacement)
      expect(given.system.dialog.fatal).toHaveBeenCalledWith(
        replacement ? expect.stringMatching(/neuen Datei|new file/i) : expect.any(String),
        expect.stringMatching(/Prüfsumme|checksum/i)
      )
    } finally {
      app.dispose()
    }
  }
)

it.each([0, 1])('meldet eine verfehlte Zielversion und öffnet GitHub nur auf Wunsch (%s)', async (answer) => {
  const { shell } = packaged()
  const given = parts('win32')
  vi.mocked(given.system.dialog.message).mockResolvedValue(answer)
  const open = vi.spyOn(given.system.shell, 'openUrl').mockResolvedValue(undefined)
  const app = compose({ ...given, updater: () => ({ ...fakeUpdater(), missedVersion: '2.0.0' }) }, shell)
  try {
    await settle()
    expect(given.system.dialog.message).toHaveBeenCalledWith(
      null,
      expect.objectContaining({ message: 'Update nicht installiert', detail: expect.stringContaining('2.0.0') })
    )
    if (answer === 1) expect(open).toHaveBeenCalledWith('https://github.com/MichaelKayos/Minimap/releases/tag/v2.0.0')
    else expect(open).not.toHaveBeenCalled()
  } finally {
    app.dispose()
  }
})

it('wartet in will-quit die Windows-Prozessprüfung über die normale Schrittfrist hinaus ab', async () => {
  const { shell, emit, registered } = packaged()
  const updater = fakeUpdater()
  updater.install.mockImplementation(async () => {
    await new Promise<void>((resolve) => setTimeout(resolve, 15000))
    return { value: true }
  })
  const updateWait = vi.fn(async (_text: string, _signal: AbortSignal) => {})
  const app = compose({ ...parts('win32'), updater: () => updater, updateWait }, shell)
  try {
    await settle()
    vi.useFakeTimers()
    const quit = { preventDefault: vi.fn() }
    emit('before-quit', quit)
    emit('will-quit', quit)
    await vi.advanceTimersByTimeAsync(11000)
    expect(registered().ipc).toBeGreaterThan(0)
    expect(updateWait).toHaveBeenCalledOnce()
    const signal = updateWait.mock.calls[0]![1]
    expect(signal.aborted).toBe(false)
    await vi.advanceTimersByTimeAsync(5000)
    expect(signal.aborted).toBe(true)
    expect(registered().ipc).toBe(0)
  } finally {
    vi.useRealTimers()
    app.dispose()
  }
})

it('liefert dem Menü denselben Update-Dienst wie der App', async () => {
  const { shell } = packaged()
  const given = parts('win32')
  const menu = vi.fn(given.menu)
  const updater = fakeUpdater()
  const app = compose({ ...given, menu, updater: () => updater }, shell)
  try {
    await settle()
    const updates = menu.mock.calls[0]![0].updates!
    expect(updates.state().status).toBe('ready')
    expect(updates.snapshot().status).toBe('ready')
    expect(updater.windowsProcesses).toHaveBeenCalledTimes(2)
  } finally {
    app.dispose()
  }
})

it('überspringt die Installation ohne Empfänger für Abmeldeanfragen', async () => {
  const { shell, emit } = packaged()
  shell.watchSessionEnd = () => {
    throw new Error('Empfänger fehlt')
  }
  const updater = fakeUpdater()
  const app = compose({ ...parts('win32'), updater: () => updater }, shell)
  try {
    await settle()
    const quit = { preventDefault: vi.fn() }
    emit('before-quit', quit)
    emit('will-quit', quit)
    await settle()
    expect(updater.download).toHaveBeenCalledOnce()
    expect(updater.install).not.toHaveBeenCalled()
  } finally {
    app.dispose()
  }
})

it.each(['query-session-end', 'session-end'])('stoppt die Übergabe bei %s am letzten Fenster', async (event) => {
  const { shell, emit } = packaged()
  const dispose = vi.fn()
  let notify: (() => void) | undefined
  shell.watchSessionEnd = (_system, end, query) => {
    notify = event === 'session-end' ? end : query
    return { dispose }
  }
  const updater = fakeUpdater()
  const cancelled: boolean[] = []
  updater.install.mockImplementation(async (_restart, stop) => {
    cancelled.push(stop())
    notify?.()
    cancelled.push(stop())
    return { reason: 'unknown' }
  })
  const app = compose({ ...parts('win32'), updater: () => updater }, shell)
  try {
    await settle()
    const quit = { preventDefault: vi.fn() }
    emit('before-quit', quit)
    emit('will-quit', quit)
    await settle()
    expect(cancelled).toEqual([false, true])
    expect(dispose).toHaveBeenCalledOnce()
  } finally {
    app.dispose()
  }
})
