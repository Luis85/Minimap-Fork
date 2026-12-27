import type { AbsolutePath } from '../../../shared/brands'
import { folderKey, type PathPlatform } from '../../../shared/path-containment'
import { isRecord } from '../../../shared/util/as-object'
import type { AgentActivationFiles } from '../../ports/agent-activations'
import type { AppData, AppFile } from '../../ports/app-data'
import { sha256OfText } from '../node-hash'

const activationKey = (folder: string, paths: PathPlatform) => sha256OfText(folderKey(folder, paths))

export const activationFile = (folder: string, paths: PathPlatform): AppFile =>
  `agent-activations-${activationKey(folder, paths)}.json`

/** Ein Umzug ersetzt keine Erteilung am Ziel (ADR 0048). Die Nutzerwahl bleibt erhalten, bis sie für das
 * neue Projekt bestätigt wird. Unbekannte Formate und Dateien eines anderen Ordners gelten ohnehin nicht. */
export function suspendAtTarget(current: unknown, target: string, paths: PathPlatform): unknown {
  if (!isRecord(current) || current['format'] !== 1 || current['folder'] !== activationKey(target, paths))
    return current
  const agents = current['agents']
  if (!Array.isArray(agents) || !agents.every(isRecord)) return current
  return { ...current, agents: agents.map((entry) => ({ ...entry, suspended: true })) }
}

/** Eine beschädigte Datei bleibt erhalten und sperrt nur ihren eigenen Ordner (A28). */
export function jsonAgentActivations(
  data: Pick<AppData, 'read' | 'update'>,
  paths: PathPlatform
): AgentActivationFiles {
  const file = (folder: AbsolutePath) => activationFile(folder, paths)
  return {
    key: (folder) => activationKey(folder, paths),
    read: (folder) => data.read(file(folder)),
    update: (folder, change) => data.update(file(folder), change, { onCorrupt: 'preserve' })
  }
}
