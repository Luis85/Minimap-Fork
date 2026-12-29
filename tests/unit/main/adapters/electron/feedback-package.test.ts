/** Die Paketfreigabe verwendet nur Angaben des laufenden Electron-Prozesses. */
import { describe, expect, it, vi } from 'vitest'
import { allowsPackagedFeedback } from '@src/main/adapters/electron/feedback-package'

vi.mock('electron', () => ({ app: {} }))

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
