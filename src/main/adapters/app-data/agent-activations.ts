import { readdir } from 'node:fs/promises'
import type { AbsolutePath } from '../../../shared/brands'
import { containsPath, folderKey, type PathPlatform } from '../../../shared/path-containment'
import { isRecord } from '../../../shared/util/as-object'
import type { AgentActivationFiles } from '../../ports/agent-activations'
import type { AppData, AppFile } from '../../ports/app-data'
import { sha256OfText } from '../node-hash'

const activationKey = (folder: string, paths: PathPlatform) => sha256OfText(folderKey(folder, paths))

export const activationFile = (folder: string, paths: PathPlatform): AppFile =>
  `agent-activations-${activationKey(folder, paths)}.json`

/** Nur im lokalen Profil. Weder der Pfad aus der Datei noch der Dateiname bestimmt einen Zugriff im Projekt. */
function validPath(path: unknown, platform: PathPlatform): path is string {
  if (typeof path !== 'string' || path.includes('\0') || !containsPath(path, path, platform)) return false
  return !path.split(platform === 'win32' ? /[\\/]/ : '/').some((part) => part === '.' || part === '..')
}

function activationPath(data: Pick<AppData, 'read'>, name: string, platform: PathPlatform) {
  const match = /^agent-activations-([0-9a-f]{64})\.json$/.exec(name)
  if (!match) return
  const file = `agent-activations-${match[1]}.json` as const
  const first = data.read(file)
  const read = !first.ok && first.reason === 'io' ? data.read(file) : first
  if (!read.ok && read.reason === 'io') return null
  if (!read.ok || !read.value) return
  const { path, folder, format } = read.value
  if (format !== 1 || folder !== match[1] || !validPath(path, platform)) return
  return activationFile(path, platform) === name ? path : undefined
}

/** Auch separat geöffnete tiefe Unterordner haben möglicherweise nur diese eine Spur im Profil. */
export async function activationPaths(data: Pick<AppData, 'read'>, profile: AbsolutePath, platform: PathPlatform) {
  const paths: string[] = []
  const failed: string[] = []
  for (const entry of await readdir(profile, { withFileTypes: true })) {
    if (!entry.isFile()) continue
    const path = activationPath(data, entry.name, platform)
    if (path === null) failed.push(entry.name)
    else if (path !== undefined) paths.push(path)
  }
  return { paths, failed }
}

/** Ein Umzug ersetzt keine Erteilung am Ziel (ADR 0048). Die Nutzerwahl bleibt erhalten, bis sie für das
 * neue Projekt bestätigt wird. Unbekannte Formate und Dateien eines anderen Ordners gelten ohnehin nicht. */
export function suspendAtTarget(current: unknown, target: string, paths: PathPlatform): unknown {
  if (!isRecord(current) || current['format'] !== 1 || current['folder'] !== activationKey(target, paths))
    return current
  const agents = current['agents']
  if (!Array.isArray(agents) || !agents.every(isRecord)) return current
  return { ...current, agents: agents.map((entry) => ({ ...entry, suspended: true })) }
}

/** Der Kern prüft das eigentliche Format. Ohne Zuordnung zu einem Pfad sind frühere Umzüge nicht
 * feststellbar, deshalb ruhen solche Freigaben bis zur ausdrücklichen Bestätigung. */
function payload(current: unknown, folder: AbsolutePath, platform: PathPlatform) {
  if (!isRecord(current)) return current
  const { path, ...content } = current
  if (path === undefined) return suspendAtTarget(content, folder, platform)
  if (!validPath(path, platform) || folderKey(path, platform) !== folderKey(folder, platform)) return null
  return content
}

/** Eine beschädigte Datei bleibt erhalten und sperrt nur ihren eigenen Ordner (A28). */
export function jsonAgentActivations(
  data: Pick<AppData, 'read' | 'update'>,
  paths: PathPlatform
): AgentActivationFiles {
  const file = (folder: AbsolutePath) => activationFile(folder, paths)
  return {
    key: (folder) => activationKey(folder, paths),
    read(folder) {
      const read = data.read(file(folder))
      if (!read.ok || !read.value) return read
      const value = payload(read.value, folder, paths)
      return isRecord(value) ? { ok: true, value } : { ok: false, reason: 'corrupt' }
    },
    update(folder, change) {
      if (!validPath(folder, paths)) return { ok: false, reason: 'corrupt' }
      return data.update(
        file(folder),
        (current) => {
          const content = payload(current, folder, paths)
          if (content === null) return undefined
          const next = change(content)
          return isRecord(next) ? { ...next, path: folder } : undefined
        },
        { onCorrupt: 'preserve' }
      )
    }
  }
}
