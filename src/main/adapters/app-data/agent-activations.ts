import type { AbsolutePath } from '../../../shared/brands'
import { folderKey, type PathPlatform } from '../../../shared/path-containment'
import type { AgentActivationFiles } from '../../ports/agent-activations'
import type { AppData, AppFile } from '../../ports/app-data'
import { sha256OfText } from '../node-hash'

/** Eine beschädigte Datei bleibt erhalten und sperrt nur ihren eigenen Ordner (A28). */
export function jsonAgentActivations(data: Pick<AppData, 'read' | 'update'>, paths: PathPlatform): AgentActivationFiles {
  const key = (folder: AbsolutePath) => sha256OfText(folderKey(folder, paths))
  const file = (folder: AbsolutePath): AppFile => `agent-activations-${key(folder)}.json`
  return {
    key,
    read: (folder) => data.read(file(folder)),
    update: (folder, change) => data.update(file(folder), change, { onCorrupt: 'preserve' })
  }
}
