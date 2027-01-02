/** Die Paketfreigabe verwendet nur Angaben des laufenden Electron-Prozesses. */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { allowsPackagedFeedback, isPackagedFeedbackApp } from '@src/main/adapters/electron/feedback-package'

const info = vi.hoisted(() => vi.fn(() => ({ packaged: true, appPath: '' })))
vi.mock('@src/main/adapters/electron/app-shell', () => ({ electronAppShell: { info } }))

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

const packaged = {
  appPath: '/opt/Minimap/resources/app.asar',
  resourcesPath: '/opt/Minimap/resources',
  platform: 'linux',
  development: false,
  defaultApp: undefined,
  packaged: true
} as const

describe('Paketfreigabe für öffentliches Feedback', () => {
  it.each([
    ['linux', '/opt/Minimap/resources', '/opt/Minimap/resources/./app.asar'],
    ['linux', '/tmp/.mount_Minimap123/resources', '/tmp/.mount_Minimap123/resources/app.asar'],
    ['darwin', '/Applications/Minimap.app/Contents/Resources', '/Applications/Minimap.app/Contents/Resources/app.asar'],
    ['win32', 'C:\\Minimap\\Resources', 'c:/minimap/resources/app.asar'],
    ['win32', '\\\\server\\share\\Minimap\\resources', '\\\\server\\share\\Minimap\\resources\\app.asar']
  ] as const)('erlaubt den Paketpfad unter %s (%s)', (platform, resourcesPath, appPath) => {
    expect(allowsPackagedFeedback({ ...packaged, platform, resourcesPath, appPath })).toBe(true)
  })

  it.each([
    ['Entwicklungsbau', { development: true }],
    ['ungepackte Vorschau', { packaged: false }],
    ['Standard-Electron trotz Paketstatus', { defaultApp: true }],
    ['Quellordner trotz Paketstatus', { appPath: '/workspace/minimap' }],
    ['ASAR an einem anderen Ort', { appPath: '/tmp/Minimap/resources/app.asar' }],
    ['Datei unter dem ASAR-Pfad', { appPath: '/opt/Minimap/resources/app.asar/package.json' }],
    ['fehlender Ressourcenpfad', { resourcesPath: undefined }],
    ['relativer Ressourcenpfad', { resourcesPath: 'resources', appPath: 'resources/app.asar' }],
    [
      'Windows-Pfad ohne Laufwerk',
      { platform: 'win32', resourcesPath: 'C:\\resources', appPath: '\\resources\\app.asar' }
    ]
  ] as const)('verweigert den Zugriff bei %s', (_kind, changed) => {
    expect(allowsPackagedFeedback({ ...packaged, ...changed })).toBe(false)
  })
})

describe('Angaben des Electron-Prozesses', () => {
  it.each([
    ['Paket', false, undefined, true],
    ['Entwicklungsbau mit Paketstatus und ASAR-Pfad', true, undefined, false],
    ['Standard-Electron mit Paketstatus und ASAR-Pfad', false, true, false]
  ] as const)('bewertet die Startumgebung %s', (_kind, development, defaultApp, allowed) => {
    info.mockReturnValue({ packaged: true, appPath: packaged.appPath })
    vi.stubEnv('DEV', development)
    vi.stubGlobal(
      'process',
      Object.create(process, {
        defaultApp: { value: defaultApp },
        resourcesPath: { value: packaged.resourcesPath }
      })
    )
    expect(isPackagedFeedbackApp(packaged.platform)).toBe(allowed)
  })
})
