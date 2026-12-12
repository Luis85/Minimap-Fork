import type { AbsolutePath } from '../../shared/brands'
import type { Session } from '../../shared/session'
import { createBrowserStudio, createSourceResolver } from '../browser'
import type { AppData } from '../ports/app-data'
import type { BrowserHost } from '../ports/browser-host'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { Page } from '../ports/page'
import { createStudioAssignments, createStudioSources } from '../studio'

type StudioDependencies = Parameters<typeof createBrowserStudio>[0]

interface BrowserStudioParts extends Pick<StudioDependencies, 'scopeOf' | 'log' | 'watcher' | 'captureStore'> {
  parts: { browserHost(log: StudioDependencies['log']): BrowserHost }
  files: Pick<EnvironmentFiles, 'list' | 'readText'>
  appData: AppData
}

/** Was erst nach dem Studio entsteht und darum erst beim Öffnen eines Tabs gefragt wird. */
interface Later {
  sessions: {
    environmentSessions(
      environment: AbsolutePath
    ): Promise<Pick<Session, 'id' | 'replaces' | 'worktree' | 'worktreeRemoved'>[]>
  }
  registry: { environmentOf(page: Pick<Page, 'id'>): { path: AbsolutePath } | null | undefined }
}

/**
 * Das Studio der Browser-Tabs mit seinen Quellen (design-studio/11): registrierte Dev-Herkünfte und
 * die Wurzel einer Datei (S12) aus der Ablage des Studios, die Umgebung aus dem Fenster.
 */
export function browserTabsOf({ parts, files, ...studio }: BrowserStudioParts, later: () => Later) {
  const sources = createStudioSources({
    files,
    assignments: createStudioAssignments(studio.appData),
    sessionsOf: (environment) => later().sessions.environmentSessions(environment)
  })
  const resolve = createSourceResolver({
    environmentOf: (page) => later().registry.environmentOf(page)?.path,
    registeredOrigin: sources.registeredOrigin,
    fileRoot: sources.fileRoot
  })
  return createBrowserStudio({ ...studio, host: parts.browserHost(studio.log), resolve })
}
