/** Wo der App Server eines Codex-Turns startet und wie er den Server der Ordnerwerkzeuge startet (agent-inbox/17). */
import { FOLDER_SERVER_DATA, FOLDER_SERVER_SANDBOXES } from '../../shared/mcp/folder-server'
import type { AppFiles } from '../host'
import type { HostPlatform } from '../ports/host-platform'
import { hooksFoldersOn } from '../adapters/git-cli/hooks-folders'
import { serverCommand } from '../adapters/studio-tool/host'
import { dataFolderPlaces } from './data-folder-parts'

export function codexTurnPlace(
  appFiles: AppFiles,
  platform: Pick<HostPlatform, 'id' | 'runGit' | 'defaultProfileDirs'>,
  entry: string
) {
  const { id: system, runGit } = platform
  const { packaged } = appFiles.info()
  const { folder, sandboxes } = dataFolderPlaces(appFiles, platform)
  return {
    hooksFolders: hooksFoldersOn({ runGit }),
    home: appFiles.file('codex-turn', 'start'),
    folderServer: serverCommand(
      { folder: appFiles.file('codex-turn'), packaged, system, execPath: process.execPath, entry },
      { kind: 'folder', env: { [FOLDER_SERVER_DATA]: folder, [FOLDER_SERVER_SANDBOXES]: sandboxes } }
    )
  }
}
