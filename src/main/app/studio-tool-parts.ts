/**
 * Das Studio-Werkzeug `report_result` im Zusammenbau (design-studio/24): Gateway
 * und Dateien aus `src/main/studio/tool.ts` mit dem Port aus den Teilen der App,
 * den Wörtern der Auftragsdatei in beiden Sprachen und der PID einer Session
 * aus `claude agents`.
 */
import type { SessionId } from '../../shared/brands'
import { LANGUAGES, messagesFor } from '../../shared/i18n'
import { messages } from '../../shared/i18n/current'
import { pathPlatformFor } from '../../shared/path-containment'
import type { AppData } from '../ports/app-data'
import type { ClaudeCli } from '../ports/claude-cli'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { Logger } from '../ports/logger'
import type { StudioToolHost } from '../ports/studio-tool'
import { createStudioTool, type StudioTool } from '../studio'

interface StudioToolSources {
  host: StudioToolHost | undefined
  appData: AppData
  files: EnvironmentFiles
  platform: string
  cli: Pick<ClaudeCli, 'listAgents'>
  log: Pick<Logger, 'error'>
}

/** Die PID laut `claude agents`; eine Zahl nur, wenn die Liste sie nennt. */
async function pidOf(cli: StudioToolSources['cli'], session: SessionId): Promise<number | undefined> {
  const listed = (await cli.listAgents()).find(({ sessionId }) => sessionId === session)
  return typeof listed?.pid === 'number' ? listed.pid : undefined
}

export function createAppStudioTool({ host, appData, files, platform, cli, log }: StudioToolSources): StudioTool {
  return createStudioTool({
    host,
    appData,
    files,
    platform: pathPlatformFor(platform),
    pidOf: (session) => pidOf(cli, session),
    words: () => ({
      write: messages().studio.handoff.document,
      known: LANGUAGES.map((language) => messagesFor(language).studio.handoff.document)
    }),
    log
  })
}
