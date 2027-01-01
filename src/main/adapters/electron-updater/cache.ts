import { readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import * as v from 'valibot'
import { isReleaseVersion } from '../../../shared/releases/version'
import { compareVersions } from '../../../shared/util/semver'
import { readYamlHead } from '../../../shared/yaml-head'

const config = v.object({ updaterCacheDirName: v.pipe(v.string(), v.regex(/^[a-zA-Z0-9_-]+$/)) })
const pending = v.object({ fileName: v.string() })

/** Nur ein Hinweis aus dem Cache von electron-updater 7. Der Pfad wird nie zum Installieren verwendet.
 * Erst die Prüfung am aktuellen Feed und downloadUpdate() der Bibliothek geben ein Paket dafür frei. */
export function cachedInstaller(
  current: string,
  local = process.env['LOCALAPPDATA'],
  resources = process.resourcesPath
): boolean {
  if (!local) return false
  try {
    const data = readYamlHead(readFileSync(join(resources, 'app-update.yml'), 'utf8'))?.data
    if (!v.is(config, data)) return false
    const dir = join(local, data.updaterCacheDirName, 'pending')
    const metadata = join(dir, 'update-info.json')
    if (statSync(metadata).size > 16384) return false
    const info: unknown = JSON.parse(readFileSync(metadata, 'utf8'))
    if (!v.is(pending, info)) return false
    const version = /^Minimap-Setup-([\w.-]+)-[a-f0-9]{7,40}-x64\.exe$/.exec(info.fileName)?.[1]
    if (!version || !isReleaseVersion(version) || compareVersions(version, current) <= 0) return false
    return statSync(join(dir, info.fileName)).isFile()
  } catch {
    return false
  }
}
