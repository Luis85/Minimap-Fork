/** Erkennt für öffentliches Feedback, ob Electron die Anwendung aus dem Paket geladen hat. */
import { posix, win32 } from 'node:path'
import { pathPlatformFor, samePath } from '../../../shared/path-containment'
import type { PlatformId } from '../../ports/host-platform'
import { electronAppShell } from './app-shell'

interface FeedbackPackage {
  readonly development: boolean
  readonly packaged: boolean
  readonly defaultApp: boolean | undefined
  readonly appPath: string
  readonly resourcesPath: string | undefined
  readonly platform: NodeJS.Platform
}

/** Der Paketstatus allein sagt nicht, welcher Electron-Einstieg oder welche Anwendung geladen wurde. */
export function allowsPackagedFeedback({
  development,
  packaged,
  defaultApp,
  appPath,
  resourcesPath,
  platform
}: FeedbackPackage): boolean {
  if (development !== false || packaged !== true || defaultApp || !resourcesPath) return false
  const paths = platform === 'win32' ? win32 : posix
  return samePath(paths.join(resourcesPath, 'app.asar'), appPath, pathPlatformFor(platform))
}

export function isPackagedFeedbackApp(platform: PlatformId): boolean {
  const { packaged, appPath } = electronAppShell.info()
  return allowsPackagedFeedback({
    development: import.meta.env.DEV,
    packaged,
    defaultApp: process.defaultApp,
    appPath,
    resourcesPath: process.resourcesPath,
    platform
  })
}
