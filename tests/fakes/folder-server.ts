/** Ein Aufruf beim echten MCP-Server der Ordnerwerkzeuge (agent-inbox/17), im selben Prozess statt über einen Start. */
import { CREDENTIAL_FILES } from '../../src/shared/credential-files'
import { join } from 'node:path'
import { PassThrough } from 'node:stream'
import { runFolderToolsServer } from '@src/main/adapters/folder-tools/server-run'
import { realPlaces } from '@src/main/adapters/node-files/real-places'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { ripgrepFolderSearch } from '@src/main/adapters/ripgrep/folder-search'
import { pathPlatform } from '@src/main/adapters/platform'
import { createDataFolder } from '@src/main/data-folder'
import { createToolRegistry, folderTools, folderWriteTools } from '@src/main/local-agent'
import { FOLDER_SERVER_DATA, FOLDER_SERVER_SANDBOXES } from '@src/shared/mcp/folder-server'

/** Wo Minimaps Datenordner hier liegt, wenn der Test keinen nennt: neben jedem Projekt des Tests. */
const ELSEWHERE = {
  [FOLDER_SERVER_DATA]: import.meta.dirname,
  [FOLDER_SERVER_SANDBOXES]: join(import.meta.dirname, 'Sandboxes')
}

/** Die Antwort des Servers auf `tools/call`, wie der Client sie weitergibt. */
export async function folderCall(env: Record<string, string>, name: string, input: object): Promise<unknown> {
  const stdin = new PassThrough()
  const lines: string[] = []
  let answered: () => void = () => {}
  const answer = new Promise<void>((resolve) => (answered = resolve))
  const write = (text: string) => {
    lines.push(text)
    answered()
  }
  const done = runFolderToolsServer({ env: { ...ELSEWHERE, ...env }, stdin, write }, (hooks, places) => {
    const dataFolder = createDataFolder({
      credentialFiles: () => CREDENTIAL_FILES,
      places: realPlaces,
      platform: pathPlatform,
      personalFiles: [],
      ...places
    })
    const files = { ...environmentFiles, dataFolder }
    return createToolRegistry([
      ...folderTools({ files, search: ripgrepFolderSearch }),
      ...(hooks ? folderWriteTools(files, hooks) : [])
    ])
  })
  stdin.write(
    JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: input } }) + '\n'
  )
  // Das Ende der Eingabe bricht einen laufenden Aufruf ab.
  await Promise.race([answer, done])
  stdin.end()
  await done
  return JSON.parse(lines[0]!).result
}
