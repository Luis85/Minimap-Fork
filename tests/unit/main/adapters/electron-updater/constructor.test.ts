/** Vom installierten Paket bis zum ersten eigenen Start des v7-Updaters (updates/03). */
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
  AppImageUpdater: class {},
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
