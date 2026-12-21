import type { AbsolutePath } from '../../shared/brands'
import type { Session } from '../../shared/session'
import { createSourceResolver } from '../chat-preview'
import type { AppData } from '../ports/app-data'
import type { AppFiles } from '../host'
import type { CaptureStore } from '../ports/capture-store'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { Connection } from '../ports/connection'
import type { Disposable } from '../ports/disposable'
import type { Guests } from './guest-parts'
import { createStudioAssignments, createStudioSources } from '../studio'

interface BrowserStudioParts {
  parts: { captureStore(file: AppFiles['file']): CaptureStore }
  appFiles: Pick<AppFiles, 'file'>
  files: Pick<EnvironmentFiles, 'list' | 'readText'>
  appData: AppData
  /** Die Gäste des Kerns, bei denen das Studio sich anmeldet. */
  guests: Pick<Guests, 'register'>
}

/** Was erst nach dem Studio entsteht und darum erst beim Öffnen eines Tabs gefragt wird. */
interface Later {
  sessions: {
    environmentSessions(
      environment: AbsolutePath
    ): Promise<Pick<Session, 'id' | 'replaces' | 'worktree' | 'worktreeRemoved'>[]>
  }
  registry: { environmentOf(page: Pick<Connection, 'id'>): { path: AbsolutePath } | null | undefined }
}

/**
 * Die Browser-Tabs des Studios mit ihren Quellen (design-studio/11): registrierte Dev-Herkünfte und die Wurzel
 * einer Datei (S12) aus der Ablage des Studios, die Umgebung aus dem Fenster. Das Studio meldet sie bei den Gästen
 * des Kerns an (erweiterungen/30); `dispose` der Anmeldung schließt seine Tabs.
 */
export function browserTabsOf(
  { parts, appFiles, files, guests, ...studio }: BrowserStudioParts,
  later: () => Later
): Disposable {
  const sources = createStudioSources({
    files,
    assignments: createStudioAssignments(studio.appData),
    sessionsOf: (environment) => later().sessions.environmentSessions(environment)
  })
  const resolve = createSourceResolver({
    environmentOf: (page) => later().registry.environmentOf(page)?.path,
    registeredOrigin: sources.registeredOrigin,
    fileRoot: async (environment, prototypeId) => (await sources.fileRoot(environment, prototypeId)).root
  })
  const captureStore = parts.captureStore(appFiles.file)
  return guests.register({ captureStore, resolve })
}
