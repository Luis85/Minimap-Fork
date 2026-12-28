import { dirname, join } from 'node:path'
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
vi.mock('@src/main/adapters/electron-updater', async (original) => ({
  ...(await original<typeof import('@src/main/adapters/electron-updater')>()),
  createUpdater
}))
const { hostParts } = await import('@src/main/app/host-parts')

it('liefert dem Windows-Updater für jede Messung die aktuellen Electron-PIDs', () => {
  const report = vi.fn()
  hostParts(parts('win32').platform).updater?.('profil', report)
  expect(createUpdater).toHaveBeenCalledWith('win32', undefined, expect.any(Function), 'profil', report)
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

it('nimmt für Update-Rückkehr und Erweiterungsneustart dieselbe AppImage-Datei', () => {
  const directory = dirname(process.execPath)
  const image = join(directory, 'Minimap.AppImage')
  vi.stubEnv('APPIMAGE', image)
  vi.stubEnv('APPDIR', directory)
  try {
    const host = hostParts(parts('linux').platform)
    app.relaunch.mockClear()
    host.recoverUpdate?.()
    host.extensionHost?.relaunch(true)
    expect(app.relaunch).toHaveBeenCalledTimes(2)
    expect(app.relaunch).toHaveBeenNthCalledWith(1, expect.objectContaining({ execPath: image }))
    expect(app.relaunch).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ execPath: image, args: expect.arrayContaining([SAFE_MODE_SWITCH]) })
    )
    vi.stubEnv('APPDIR', join(directory, 'nicht-eingehängt'))
    host.extensionHost?.relaunch(false)
    expect(app.relaunch).toHaveBeenLastCalledWith({ args: expect.any(Array) })
  } finally {
    vi.unstubAllEnvs()
  }
})
