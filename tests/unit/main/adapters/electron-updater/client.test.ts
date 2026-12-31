import { mkdirSync, mkdtempSync, writeFileSync, rmSync, symlinkSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { cachedInstaller } from '@src/main/adapters/electron-updater/cache'
/** Paketgrenze von updates/03, ohne Electron, Netz oder Installer. */
import { describe, expect, it, vi } from 'vitest'
import { createUpdater, updateMode, ownAppImage } from '@src/main/adapters/electron-updater'
import { updateClient } from '@src/main/adapters/electron-updater/client'
import { updateFailure } from '@src/main/adapters/electron-updater/errors'

const version = '1.2.3'
const date = '2026-12-28T15:00:00.000Z'
const updateInfo = { version, releaseDate: date, releaseNotes: '## Neu' }
const fresh = () => ({ isUpdateAvailable: true, updateInfo })
const active = () => false

function setup(mode: 'notice' | 'download' = 'download') {
  const windowsProcesses = vi
    .fn<(options?: { closing: true; timeout: number }) => Promise<readonly string[] | undefined>>()
    .mockResolvedValue([])
  let emitError: (error: Error) => void = () => {}
  const client = {
    autoDownload: true,
    requestHeaders: null as null | Record<string, string>,
    crossOriginHeaders: null as null | ((names: string[]) => string[]),
    autoInstallEvent: 'onQuit' as const,
    autoRunAppAfterInstall: true,
    allowDowngrade: true,
    allowPrerelease: true,
    checkForUpdates: vi
      .fn<() => Promise<{ isUpdateAvailable: boolean; updateInfo: unknown } | null>>()
      .mockResolvedValue(fresh()),
    downloadUpdate: vi.fn(async () => ({ updateFile: 'paket' })),
    installAsync: vi.fn<(silent: boolean, restart: boolean) => Promise<boolean>>().mockResolvedValue(true),
    on: (_: 'error', handler: typeof emitError) => {
      emitError = handler
    }
  }
  const load = vi.fn(async () => client)
  const expected = { remember: vi.fn(), clear: vi.fn() }
  const port = updateClient({ expected, current: '1.0.0', mode, load, windowsProcesses })
  const ready = async () => {
    await port.check(false)
    expect(await port.download(version)).toEqual({ value: true })
  }
  return { expected, port, load, client, windowsProcesses, ready, emit: (error: Error) => emitError(error) }
}

describe('Update-Paket', () => {
  it('bleibt ohne Release-Kennung oder gültige Version aus', () => {
    expect(createUpdater('win32', () => ({ version }))).toBeUndefined()
    expect(createUpdater('win32', () => ({ version, minimapRelease: true }))).toBeUndefined()
    expect(createUpdater('win32', () => ({ version: 'x', minimapRelease: 'github' }))).toBeUndefined()
    expect(
      createUpdater('win32', () => {
        throw Error('fehlt')
      })
    ).toBeUndefined()
    expect(createUpdater('win32', () => ({ version, minimapRelease: 'github' }))).toBeDefined()
  })

  it('lädt nur unter Windows und bei beschreibbarem AppImage-Ordner', () => {
    expect(updateMode('win32', undefined)).toBe('download')
    expect(updateMode('darwin', undefined)).toBe('notice')
    expect(updateMode('linux', undefined)).toBeUndefined()
    expect(updateMode('linux', 'relativ.AppImage')).toBeUndefined()
    expect(updateMode('linux', '/apps/Minimap.AppImage', () => false)).toBe('notice')
    const canWrite = vi.fn(() => true)
    expect(updateMode('linux', '/apps/Minimap.AppImage', canWrite)).toBe('download')
    expect(canWrite).toHaveBeenCalledWith('/apps')
  })

  it('prüft erst auf Anforderung, ohne automatischen Download oder automatische Installation', async () => {
    const { port, load, client } = setup()
    expect(load).not.toHaveBeenCalled()
    expect(await port.check(false)).toEqual({
      value: {
        version,
        date,
        notes: '## Neu',
        mode: 'download',
        url: 'https://github.com/MichaelKayos/Minimap/releases/tag/v1.2.3'
      }
    })
    expect(client).toMatchObject({
      autoDownload: false,
      autoInstallEvent: 'manual',
      autoRunAppAfterInstall: false,
      allowDowngrade: false,
      allowPrerelease: false
    })
    expect(client.downloadUpdate).not.toHaveBeenCalled()
    expect(await port.download('1.2.4')).toEqual({ reason: 'invalid' })
    expect(await port.install(false, active)).toEqual({ reason: 'install' })
    expect(client.installAsync).not.toHaveBeenCalled()
  })

  it('meldet unter macOS und bei fehlendem Schreibrecht nur den Hinweis', async () => {
    const { port, client } = setup('notice')
    expect(await port.check(true)).toMatchObject({ value: { mode: 'notice', version } })
    expect(await port.download(version)).toEqual({ reason: 'invalid' })
    expect(client.downloadUpdate).not.toHaveBeenCalled()
  })

  it('hält die Vorabwahl auch bei einem unpassenden Feed ein und bietet nie einen Downgrade an', async () => {
    const { port, client } = setup()
    const result = (v: string) => ({ isUpdateAvailable: true, updateInfo: { version: v, releaseDate: new Date(date) } })
    for (const candidate of ['0.9.9', '1.0.0', '1.2.0-beta.1']) {
      client.checkForUpdates.mockResolvedValueOnce(result(candidate))
      expect(await port.check(false)).toEqual({ value: null })
    }
    client.checkForUpdates.mockResolvedValueOnce(result('1.2.0-beta.1'))
    expect(await port.check(true)).toMatchObject({ value: { version: '1.2.0-beta.1', date, notes: '' } })
    expect(client.allowPrerelease).toBe(true)
    client.checkForUpdates.mockResolvedValueOnce(result('../falsch'))
    expect(await port.check(true)).toEqual({ reason: 'invalid' })
  })

  it('gibt eine beschädigte oder unvollständige Datei nicht zur Installation frei', async () => {
    const { port, client } = setup()
    await port.check(false)
    client.downloadUpdate.mockRejectedValueOnce({ code: 'ERR_CHECKSUM_MISMATCH' })
    expect(await port.download(version)).toEqual({ reason: 'checksum' })
    client.downloadUpdate.mockResolvedValueOnce({ updateFile: '' })
    expect(await port.download(version)).toEqual({ reason: 'incomplete' })
    expect(await port.install(true, active)).toEqual({ reason: 'install' })
    expect(client.installAsync).not.toHaveBeenCalled()
  })

  it('behält das Paket für das nächste Beenden, solange ein Server läuft oder der Zustand unbekannt ist', async () => {
    const { port, client, windowsProcesses, ready } = setup()
    await ready()
    windowsProcesses.mockResolvedValueOnce(['minimap.exe']).mockResolvedValueOnce(undefined)
    expect(await port.install(false, active)).toEqual({ reason: 'busy' })
    expect(await port.install(false, active)).toEqual({ reason: 'unknown' })
    expect(client.installAsync).not.toHaveBeenCalled()
    expect(await port.install(false, active)).toEqual({ value: true })
    expect(client.installAsync).toHaveBeenCalledExactlyOnceWith(true, false)
  })

  it.each([
    { remaining: [] },
    { remaining: ['OpenConsole.exe'] },
    { remaining: ['minimap.exe'] },
    { remaining: undefined }
  ])('misst eine auslaufende Konsole beim Beenden genau einmal nach: %j', async ({ remaining }) => {
    vi.useFakeTimers()
    try {
      const { port, client, windowsProcesses, ready } = setup()
      await ready()
      windowsProcesses.mockResolvedValueOnce(['OpenConsole.exe']).mockResolvedValueOnce(remaining)
      const installing = port.install(false, active)
      await vi.advanceTimersByTimeAsync(249)
      expect(windowsProcesses).toHaveBeenCalledOnce()
      expect(client.installAsync).not.toHaveBeenCalled()
      await vi.advanceTimersByTimeAsync(1)
      const result = await installing
      expect(windowsProcesses).toHaveBeenCalledTimes(2)
      expect(windowsProcesses.mock.calls[0]?.[0]).toEqual({ closing: true, timeout: 15000 })
      expect(windowsProcesses.mock.calls[1]?.[0]?.closing).toBe(true)
      expect(windowsProcesses.mock.calls[1]?.[0]?.timeout).toBeLessThan(15000)
      if (remaining?.length === 0) {
        expect(result).toEqual({ value: true })
        expect(client.installAsync).toHaveBeenCalledExactlyOnceWith(true, false)
      } else {
        expect(result).toEqual({ reason: remaining ? 'busy' : 'unknown' })
        expect(client.installAsync).not.toHaveBeenCalled()
      }
    } finally {
      vi.useRealTimers()
    }
  })

  it('beginnt keine Installation, wenn das Abmelden während der Prozessprüfung einsetzt', async () => {
    const { port, client, windowsProcesses, ready } = setup()
    await ready()
    let ended = false
    windowsProcesses.mockImplementationOnce(async () => {
      ended = true
      return []
    })
    expect(await port.install(false, () => ended)).toEqual({ reason: 'unknown' })
    expect(client.installAsync).not.toHaveBeenCalled()
  })

  it('übergibt einen ausdrücklich bestätigten Neustart nur einmal an den Installer', async () => {
    const { port, client, windowsProcesses, ready } = setup()
    await ready()
    windowsProcesses.mockResolvedValue(['minimap-inbox.exe'])
    expect(await port.windowsProcesses()).toEqual(['minimap-inbox.exe'])
    expect(await port.install(true, active)).toEqual({ value: true })
    expect(await port.install(true, active)).toEqual({ reason: 'install' })
    expect(client.installAsync).toHaveBeenCalledExactlyOnceWith(true, true)
  })

  it('meldet die zweite Prüfsumme am Installer trotz Rückgabewert false', async () => {
    const { port, client, emit, ready } = setup()
    await ready()
    client.installAsync.mockImplementationOnce(async () => {
      emit(Object.assign(Error('Geändert'), { code: 'ERR_UPDATER_UPDATE_FILE_CHANGED' }))
      return false
    })
    expect(await port.install(false, active)).toEqual({ reason: 'checksum' })
  })

  it('lässt Abfragen nicht überholen und gibt keine Fehlertexte weiter', async () => {
    const { port, client } = setup()
    client.checkForUpdates.mockRejectedValueOnce(Error('net::ERR_INTERNET_DISCONNECTED'))
    const check = port.check(true)
    expect(await port.check(false)).toEqual({ reason: 'busy' })
    expect(await check).toEqual({ reason: 'offline' })
    expect(updateFailure({ statusCode: 429 }, 'unknown')).toBe('rate-limited')
    expect(updateFailure({ code: 'ERR_UPDATER_INVALID_VERSION' }, 'unknown')).toBe('invalid')
    expect(updateFailure({ statusCode: 503 }, 'unknown')).toBe('unreachable')
    expect(updateFailure({ code: 'ERR_STREAM_PREMATURE_CLOSE' }, 'unknown')).toBe('incomplete')
  })
})

it('erkennt nur vorhandene neuere Windows-Pakete als ungeprüft', () => {
  const root = mkdtempSync(join(tmpdir(), 'minimap-update-'))
  try {
    const pending = join(root, 'minimap-updater', 'pending')
    mkdirSync(pending, { recursive: true })
    writeFileSync(join(root, 'app-update.yml'), 'updaterCacheDirName: minimap-updater\n')
    const fileName = 'Minimap-Setup-0.2.0-abcdef12-x64.exe'
    const hint = join(pending, 'update-info.json')
    writeFileSync(hint, JSON.stringify({ fileName }))
    expect(cachedInstaller('0.1.0', root, root)).toBe(false)
    writeFileSync(join(pending, fileName), 'paket')
    expect(cachedInstaller('0.1.0', root, root)).toBe(true)
    expect(cachedInstaller('0.2.0', root, root)).toBe(false)
    writeFileSync(hint, JSON.stringify({ fileName: '../' + fileName }))
    expect(cachedInstaller('0.1.0', root, root)).toBe(false)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

it('konfiguriert vor der ersten Prüfung die v7-Weiterleitung ohne eigene Kopfzeilen', async () => {
  const { port, client } = setup()
  client.checkForUpdates.mockImplementationOnce(async () => {
    if (!client.crossOriginHeaders) throw new Error('ERR_UPDATER_CROSS_ORIGIN_HEADERS_NOT_CONFIGURED')
    return fresh()
  })
  expect(await port.check(false)).toHaveProperty('value')
  expect(client.crossOriginHeaders?.(['x-request-id', 'x-client'])).toEqual([])
})

it('überschreibt die benutzerspezifische Kennung bereits am Ursprung', async () => {
  const { port, client } = setup()
  await port.check(false)
  expect(client.requestHeaders?.['x-user-staging-id']).toBe('00000000-0000-0000-0000-000000000000')
})

it('lässt geerbte AppImage-Variablen eines fremden Programms unangetastet', () => {
  vi.stubEnv('APPIMAGE', '/opt/Fremd.AppImage')
  vi.stubEnv('APPDIR', '/tmp/.mount_Fremd')
  try {
    expect(createUpdater('linux', () => ({ version, minimapRelease: 'github' }))).toBeUndefined()
  } finally {
    vi.unstubAllEnvs()
  }
})

it('wertet keinen Fehlertext aus den Release-Notizen als GitHub-Limit', () => {
  expect(
    updateFailure({ code: 'ERR_UPDATER_INVALID_VERSION', message: 'bad feed: releaseNotes: rate limit' }, 'unknown')
  ).toBe('invalid')
  expect(updateFailure({ code: 'ERR_UPDATER_NO_PUBLISHED_VERSIONS' }, 'unreachable')).toBe('no-release')
})

it('unterscheidet einen leeren GitHub-Feed von unvollständigen Einträgen', () => {
  const code = 'ERR_XML_MISSED_ELEMENT'
  expect(updateFailure({ code, message: 'No releases in the GitHub Atom feed' }, 'unknown')).toBe('no-release')
  expect(updateFailure({ code, message: 'missing link' }, 'unknown')).toBe('invalid')
})

it('erkennt das eigene Programm auch bei verlinktem TMPDIR und schließt fremde Ziele aus', () => {
  const root = mkdtempSync(join(tmpdir(), 'minimap-mount-'))
  try {
    const actual = join(root, 'actual')
    const directory = join(actual, '.mount_Minimap')
    const foreign = directory + '2'
    const link = join(root, 'tmp')
    mkdirSync(directory, { recursive: true })
    mkdirSync(foreign)
    symlinkSync(actual, link, 'junction')
    symlinkSync(foreign, join(directory, 'elsewhere'), 'junction')
    const executable = join(directory, 'minimap')
    writeFileSync(executable, '')
    writeFileSync(join(foreign, 'minimap'), '')
    expect(ownAppImage(directory, executable)).toBe(true)
    expect(ownAppImage(join(link, '.mount_Minimap'), executable)).toBe(true)
    expect(ownAppImage(directory, join(foreign, 'minimap'))).toBe(false)
    expect(ownAppImage(directory, join(directory, 'elsewhere', 'minimap'))).toBe(false)
    expect(ownAppImage(directory, join(directory, 'missing'))).toBe(false)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

it.each([
  ['HttpError: 404 Not Found', 'no-release'],
  ['Error: HTTP_ERROR_404', 'no-release'],
  ['HttpError: 503 Service Unavailable', 'unreachable'],
  ['Error: HTTP_ERROR_503', 'unreachable'],
  ['Error: Request timed out', 'unreachable'],
  ['Error: net::ERR_TIMED_OUT', 'unreachable'],
  ['Error: net::ERR_CONNECTION_TIMED_OUT', 'unreachable'],
  ['Error: net::ERR_INTERNET_DISCONNECTED', 'offline'],
  ['HttpError: 429 Too Many Requests', 'rate-limited'],
  ['HttpError: 429', 'rate-limited'],
  ['Error: HTTP_ERROR_429', 'rate-limited'],
  ['Error: net::ERR_NAME_NOT_RESOLVED', 'unreachable'],
  ['Error: ECONNRESET', 'incomplete'],
  ['SyntaxError: invalid JSON', 'invalid']
])('erkennt bei /releases/latest nur den Fehler der ersten Zeile (%s)', (cause, reason) => {
  const code = 'ERR_UPDATER_INVALID_RELEASE_FEED'
  const message =
    'Cannot parse releases feed: Error: Unable to find latest version on GitHub (https://github.com/x/y/releases/latest), ' +
    'please ensure a production release exists: ' +
    cause +
    '\nXML:\n<entry>HTTP_ERROR_429 ERR_INTERNET_DISCONNECTED</entry>'
  expect(updateFailure({ code, message }, 'unknown')).toBe(reason)
})

it('unterscheidet eine fehlende stabile Version von einem fehlenden Paket', () => {
  const code = 'ERR_UPDATER_LATEST_VERSION_NOT_FOUND'
  const prefix =
    'Unable to find latest version on GitHub (https://github.com/x/y/releases/latest), please ensure a production release exists: '
  expect(updateFailure({ code, message: prefix + 'HttpError: 404' }, 'unknown')).toBe('no-release')
  expect(updateFailure({ code, message: prefix + 'HttpError: 503' }, 'unknown')).toBe('unreachable')
  expect(updateFailure({ code, message: prefix + 'Error: Request timed out' }, 'unknown')).toBe('unreachable')
  expect(updateFailure({ code: 'HTTP_ERROR_404', statusCode: 404 }, 'unknown')).toBe('unreachable')
})

it('wertet Hinweise auf eine fehlende Version und Netzfehler im eingebetteten XML nicht aus', () => {
  const code = 'ERR_UPDATER_INVALID_RELEASE_FEED'
  const message =
    'Cannot parse releases feed: SyntaxError: invalid JSON\r\nXML:\r\n<entry>/releases/latest HttpError: 404 Request timed out</entry>'
  expect(updateFailure({ code, message }, 'unknown')).toBe('invalid')
})

it.each([true, false])('merkt die Zielversion nur bei erfolgter Übergabe (%s)', async (accepted) => {
  const { port, client, expected, ready, windowsProcesses } = setup()
  await ready()
  windowsProcesses.mockResolvedValueOnce(['server.exe'])
  expect(await port.install(false, active)).toEqual({ reason: 'busy' })
  expect(expected.remember).not.toHaveBeenCalled()
  client.installAsync.mockImplementationOnce(async () => {
    expect(expected.remember).toHaveBeenCalledExactlyOnceWith(version)
    return accepted
  })
  await port.install(true, active)
  expect(client.installAsync).toHaveBeenCalledOnce()
  expect(expected.clear).toHaveBeenCalledTimes(accepted ? 0 : 1)
})
