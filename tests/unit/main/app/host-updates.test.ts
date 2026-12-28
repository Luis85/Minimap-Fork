import { expect, it, vi } from 'vitest'
import { SAFE_MODE_SWITCH } from '@src/shared/extension-api/host-process'
import { parts } from './compose-fakes'

const { app, createUpdater } = vi.hoisted(() => ({
  app: { getAppMetrics: vi.fn(), relaunch: vi.fn() },
  createUpdater: vi.fn<typeof import('@src/main/adapters/electron-updater').createUpdater>()
}))
vi.mock('electron', () => ({
  ...Object.fromEntries(
    'clipboard dialog ipcMain Menu nativeImage net protocol safeStorage session shell'
      .split(' ')
      .map((name) => [name, {}])
  ),
  app
}))
vi.mock('@src/main/adapters/electron-updater', () => ({ createUpdater }))
const { hostParts } = await import('@src/main/app/host-parts')

it('liefert dem Windows-Updater für jede Messung die aktuellen Electron-PIDs', () => {
  hostParts(parts('win32').platform).updater?.('profil')
  expect(createUpdater).toHaveBeenCalledWith('win32', undefined, expect.any(Function), 'profil')
  const own = createUpdater.mock.calls[0]?.[2]
  app.getAppMetrics.mockReturnValueOnce([{ pid: 33 }, { pid: 79 }]).mockReturnValueOnce([{ pid: 33 }])
  expect(own?.()).toEqual([33, 79])
  expect(own?.()).toEqual([33])
})

it('bleibt beim Wiederherstellen der bisherigen Version im abgesicherten Modus', () => {
  const argv = process.argv
  try {
    process.argv = ['Minimap', SAFE_MODE_SWITCH]
    hostParts(parts('win32').platform).recoverUpdate?.()
    expect(app.relaunch).toHaveBeenCalledWith({ args: [SAFE_MODE_SWITCH] })
  } finally {
    process.argv = argv
  }
})

it('startet nach einer abgelehnten AppImage-Installation die Datei statt des flüchtigen Mounts', () => {
  vi.stubEnv('APPIMAGE', '/opt/Minimap.AppImage')
  try {
    hostParts(parts('linux').platform).recoverUpdate?.()
    expect(app.relaunch).toHaveBeenLastCalledWith(expect.objectContaining({ execPath: '/opt/Minimap.AppImage' }))
  } finally {
    vi.unstubAllEnvs()
  }
})
