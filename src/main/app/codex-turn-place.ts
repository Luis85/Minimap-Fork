/** Wo der App Server eines Codex-Turns startet und wie er den Server der Ordnerwerkzeuge startet (agent-inbox/17). */
import type { AppFiles } from '../host'
import type { PlatformId } from '../ports/host-platform'
import { serverCommand } from '../adapters/studio-tool/host'

export function codexTurnPlace(appFiles: AppFiles, system: PlatformId, entry: string) {
  const { packaged } = appFiles.info()
  return {
    home: appFiles.file('codex-turn', 'start'),
    folderServer: serverCommand(
      { folder: appFiles.file('codex-turn'), packaged, system, execPath: process.execPath, entry },
      { kind: 'folder' }
    )
  }
}
