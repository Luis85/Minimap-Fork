/** Die Adapter für Updates der App am echten System (updates/03): Updater, Warten unter Windows und Neustart nach einem Fehler. */
import { relaunchApp, scheduleAppImageRestart } from '../adapters/electron/relaunch'
import { ownUpdateProcesses, updateWait } from '../adapters/electron/update-processes'
import { createUpdater, releaseBuild } from '../adapters/electron-updater'
import { SAFE_MODE_SWITCH } from '../../shared/extension-api/host-process'
import type { PlatformId } from '../ports/host-platform'
import type { AppParts } from './app-parts'

export const updateHostParts = (
  system: PlatformId
): Pick<AppParts, 'releaseBuild' | 'updateWait' | 'updater' | 'recoverUpdate'> => ({
  releaseBuild,
  updateWait,
  updater: (folder, report) =>
    createUpdater(system, undefined, ownUpdateProcesses, folder, report, scheduleAppImageRestart),
  recoverUpdate: (image) => relaunchApp(process.argv.includes(SAFE_MODE_SWITCH), system, image)
})
