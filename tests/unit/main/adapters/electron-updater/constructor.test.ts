import { tmpdir } from 'node:os'
/** Vom installierten Paket bis zum ersten eigenen Start des v7-Updaters (updates/03). */
import { dirname, join } from 'node:path'
import { EventEmitter } from 'node:events'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createUpdater } from '@src/main/adapters/electron-updater'

const { cachedInstaller, firstTurn } = vi.hoisted(() => ({
  cachedInstaller: vi.fn<(version: string) => boolean>(),
  firstTurn: vi.fn<(mode: string) => void>()
}))

vi.mock('@src/main/adapters/electron-updater/cache', () => ({ cachedInstaller }))
vi.mock('electron-updater', () => ({
  NsisUpdater: class {
    autoInstallEvent = 'onNextLaunch'
    on = vi.fn()
    installAsync = async () => true
    checkForUpdates = async () => ({ isUpdateAvailable: false })

    constructor() {
      // v7 kann sich gleich nach dem Konstruktor den vorgemerkten Installer ansehen.
      // Ein Wechsel erst nach dem await in configure() käme zu spät.
      queueMicrotask(() => firstTurn(this.autoInstallEvent))
    }
  },
  AppImageUpdater: class extends EventEmitter {
    installAsync = install
    downloadUpdate = async () => ({ updateFile: 'Minimap.AppImage' })
    checkForUpdates = async () => ({
      isUpdateAvailable: true,
      updateInfo: { version: '2.0.0', releaseDate: '2026-12-28' }
    })
  },
  MacUpdater: class {}
}))

const installed = () => ({ minimapRelease: 'github', version: '1.2.3' })

beforeEach(() => {
  cachedInstaller.mockReset()
  firstTurn.mockClear()
})

describe('Windows-Installer beim Start', () => {
  it.each([true, false])('übernimmt cachedInstaller für die installierte Version (Cache: %s)', (cached) => {
    cachedInstaller.mockReturnValue(cached)
    expect(createUpdater('win32', installed)?.cached).toBe(cached)
    expect(cachedInstaller).toHaveBeenCalledExactlyOnceWith('1.2.3')
  })

  it('fragt bei lokalen Builds und auf macOS keinen Windows-Installer ab', () => {
    expect(createUpdater('win32', () => ({ version: '1.2.3' }))).toBeUndefined()
    expect(createUpdater('darwin', installed)?.cached).toBe(false)
    expect(cachedInstaller).not.toHaveBeenCalled()
  })

  it('setzt manual vor der ersten Fortsetzung des Konstruktors und gibt den Cache nicht zur Installation frei', async () => {
    cachedInstaller.mockReturnValue(true)
    const updater = createUpdater('win32', installed)!
    await Promise.resolve()
    expect(firstTurn).not.toHaveBeenCalled()
    expect(await updater.check(false)).toEqual({ value: null })
    expect(firstTurn).toHaveBeenCalledExactlyOnceWith('manual')
    expect(await updater.install(true, () => false)).toEqual({ reason: 'install' })
  })
})

const install = vi.fn<(silent: boolean, restart: boolean) => Promise<boolean>>()

describe('AppImage bei noch gesperrtem Profil', () => {
  it.each([
    { renamed: true, restart: true, success: true },
    { renamed: false, restart: true, success: true },
    { renamed: true, restart: false, success: true },
    { renamed: true, restart: true, success: false }
  ])('installiert ohne Sofortstart und plant erst nach Erfolg %j', async ({ renamed, restart, success }) => {
    const folder = dirname(process.execPath)
    const image = join(tmpdir(), 'Minimap-1.2.3.AppImage')
    const destination = join(tmpdir(), 'Minimap-2.0.0.AppImage')
    const schedule = vi.fn()
    vi.stubEnv('APPDIR', folder)
    vi.stubEnv('APPIMAGE', image)
    try {
      install.mockReset().mockImplementation(async function (this: EventEmitter) {
        if (renamed) this.emit('appimage-filename-updated', destination)
        expect(schedule).not.toHaveBeenCalled()
        return success
      })
      const updater = createUpdater('linux', installed, undefined, undefined, undefined, schedule)!
      await updater.check(false)
      expect(await updater.download('2.0.0')).toEqual({ value: true })
      expect(await updater.install(restart, () => false)).toEqual(success ? { value: true } : { reason: 'install' })
      expect(install).toHaveBeenCalledExactlyOnceWith(true, false)
      if (restart && success) expect(schedule).toHaveBeenCalledExactlyOnceWith(renamed ? destination : image)
      else expect(schedule).not.toHaveBeenCalled()
    } finally {
      vi.unstubAllEnvs()
    }
  })
})
