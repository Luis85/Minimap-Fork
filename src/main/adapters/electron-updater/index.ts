/** Das installierte Paket bestimmt, ob Updates möglich sind. Lokale Builds laden nicht einmal die Bibliothek. */
import { accessSync, constants, existsSync, readFileSync, realpathSync } from 'node:fs'
import { dirname, isAbsolute, join, relative, sep } from 'node:path'
import * as v from 'valibot'
import { isReleaseVersion } from '../../../shared/releases/version'
import type { PlatformId } from '../../ports/host-platform'
import type { ProcessFailure, Updater } from '../../ports/updater'
import { expectedUpdate } from './expected'
import { cachedInstaller } from './cache'
import { updateClient } from './client'
import { windowsProcesses } from './windows-processes'

const metadata = v.object({ minimapRelease: v.literal('github'), version: v.string() })

function installedMetadata(): unknown {
  const file = join(process.resourcesPath, 'app.asar', 'package.json')
  return JSON.parse(readFileSync(file, 'utf8'))
}

function installedVersion(read: () => unknown) {
  try {
    const result = v.safeParse(metadata, read())
    if (result.success && isReleaseVersion(result.output.version)) return result.output.version
  } catch {
    // Ohne lesbare Kennung ist auch ein gepacktes Programm kein Release.
  }
  return undefined
}

export function releaseBuild(read = installedMetadata) {
  return installedVersion(read) !== undefined
}

function writable(path: string) {
  try {
    accessSync(path, constants.W_OK | constants.X_OK)
    return true
  } catch {
    return false
  }
}

export function updateMode(platform: PlatformId, image: string | undefined, canWrite = writable) {
  if (platform === 'win32') return 'download'
  if (platform === 'darwin') return 'notice'
  if (!image || !isAbsolute(image)) return undefined
  return canWrite(dirname(image)) ? 'download' : 'notice'
}

// Bei selbst gewähltem Dateinamen ersetzt v7 die Datei ohne Umbenennungsereignis.
function appImageRestart(image: string, schedule: (image: string) => void) {
  let destination = image
  return {
    renamed(path: string) {
      destination = path
    },
    replacementImage() {
      // v7 tauscht die Datei vor dem Probeaufruf aus. Erst danach kann dieser noch scheitern.
      return destination !== image && !existsSync(image) && existsSync(destination) ? destination : undefined
    },
    restartImage() {
      schedule(destination)
    }
  }
}

async function updaterFor(platform: PlatformId, image?: ReturnType<typeof appImageRestart>) {
  const { NsisUpdater, AppImageUpdater, MacUpdater } = await import('electron-updater')
  const UpdaterClass = { win32: NsisUpdater, linux: AppImageUpdater, darwin: MacUpdater }[platform]
  const client = new UpdaterClass()
  // Schon vor dem ersten await nach dem Konstruktor: v7 prüft selbst auf einen vorgemerkten Start.
  client.autoInstallEvent = 'manual'
  client.logger = null
  if (image) client.on('appimage-filename-updated', image.renamed)
  return client
}

export function ownAppImage(directory: string | undefined, executable: string): boolean {
  if (!directory || !isAbsolute(directory) || !isAbsolute(executable)) return false
  try {
    // APPDIR kann den Link aus TMPDIR enthalten, process.execPath bereits das aufgelöste Ziel.
    const mount = realpathSync.native(directory)
    if (dirname(mount) === mount) return false
    const path = relative(mount, realpathSync.native(executable))
    return !!path && path !== '..' && !path.startsWith('..' + sep) && !isAbsolute(path)
  } catch {
    return false
  }
}

export function createUpdater(
  platform: PlatformId,
  read = installedMetadata,
  own: () => readonly number[] = () => [],
  folder?: string,
  report?: (reason: ProcessFailure) => void,
  scheduleRestart?: (image: string) => void
): Updater | undefined {
  const current = installedVersion(read)
  if (!current) return undefined
  // APPIMAGE und APPDIR können aus dem Terminal einer anderen Anwendung stammen.
  if (platform === 'linux' && !ownAppImage(process.env['APPDIR'], process.execPath)) return undefined
  const image = process.env['APPIMAGE']
  const mode = updateMode(platform, image)
  if (!mode) return undefined
  const restart = platform === 'linux' && image && scheduleRestart ? appImageRestart(image, scheduleRestart) : undefined
  if (platform === 'linux' && mode === 'download' && !restart) return undefined
  const expected = folder && mode === 'download' ? expectedUpdate(folder) : undefined
  return {
    ...(restart && { replacementImage: restart.replacementImage }),
    missedVersion: expected?.missed(current),
    cached: platform === 'win32' && cachedInstaller(current),
    ...updateClient({
      ...(expected && { expected }),
      current,
      mode,
      load: () => updaterFor(platform, restart),
      ...(restart && { restartImage: restart.restartImage }),
      windowsProcesses:
        platform === 'win32' ? (options) => windowsProcesses(own, report, undefined, options) : async () => []
    })
  }
}
