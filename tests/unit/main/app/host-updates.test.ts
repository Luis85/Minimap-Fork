import { dirname, join } from 'node:path'
import { expect, it, vi } from 'vitest'
import { SAFE_MODE_SWITCH } from '@src/shared/extension-api/host-process'
import { parts } from './compose-fakes'

const { app, createUpdater, spawn } = vi.hoisted(() => ({
  spawn: vi.fn((_command: string, _args: string[], _options: { env: NodeJS.ProcessEnv }) => ({
    once: vi.fn(),
    unref: vi.fn()
  })),
  app: {
    getPath: () => '/tmp',
    getAppPath: vi.fn(),
    getVersion: vi.fn(),
    once: vi.fn(),
    getAppMetrics: vi.fn(),
    relaunch: vi.fn()
  },
  createUpdater: vi.fn<typeof import('@src/main/adapters/electron-updater').createUpdater>()
}))
vi.mock('node:child_process', async (original) => ({
  ...(await original<typeof import('node:child_process')>()),
  spawn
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
  expect(createUpdater).toHaveBeenCalledWith(
    'win32',
    undefined,
    expect.any(Function),
    'profil',
    report,
    expect.any(Function)
  )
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

it('nimmt nur für die Update-Rückkehr das übergebene Ersatz-AppImage', () => {
  const directory = dirname(process.execPath)
  const image = join(directory, 'Minimap.AppImage')
  vi.stubEnv('APPIMAGE', image)
  vi.stubEnv('ARGV0', image)
  vi.stubEnv('OWD', directory)
  vi.stubEnv('APPDIR', directory)
  try {
    const host = hostParts(parts('linux').platform)
    app.relaunch.mockClear()
    const replacement = join(directory, 'Minimap-2.AppImage')
    host.recoverUpdate?.(replacement)
    host.extensionHost?.relaunch(true)
    expect(app.relaunch).not.toHaveBeenCalled()
    expect(spawn).not.toHaveBeenCalled()
    expect(app.once).toHaveBeenCalledTimes(2)
    for (const [event, start] of app.once.mock.calls) {
      expect(event).toBe('quit')
      start()
    }
    const prefix = ['bash', '-c', expect.any(String), 'bash', String(process.pid), '', join('/tmp', 'main.log'), '300']
    const options = expect.objectContaining({ cwd: directory, detached: true, stdio: 'ignore' })
    expect(spawn).toHaveBeenNthCalledWith(
      1,
      '/usr/bin/env',
      [...prefix, replacement, ...process.argv.slice(1)],
      options
    )
    expect(spawn).toHaveBeenNthCalledWith(
      2,
      '/usr/bin/env',
      [...prefix, image, ...process.argv.slice(1), SAFE_MODE_SWITCH],
      options
    )
    for (const [, , launch] of spawn.mock.calls) {
      expect(launch.env).not.toHaveProperty('APPDIR')
      expect(launch.env).not.toHaveProperty('ARGV0')
      expect(launch.env).not.toHaveProperty('OWD')
    }
    vi.stubEnv('APPDIR', join(directory, 'nicht-eingehängt'))
    host.extensionHost?.relaunch(false)
    expect(app.relaunch).toHaveBeenLastCalledWith({ args: expect.any(Array) })
  } finally {
    vi.unstubAllEnvs()
  }
})
