/**
 * Ob in einem Ordner noch etwas arbeitet, bevor der Kern ihn als nicht mehr offen führt (agenten-zugriff/47): Fehlt ein
 * ohne Fenster geöffneter Ordner, bleibt er offen, solange dort eine Session, eine Shell, eine Erweiterung oder
 * ein Auftrag eines Workflows läuft.
 * Gezählt wird wie beim Halten des Kerns (`held.ts`), nur für einen Ordner. Was sich nicht feststellen lässt, zählt als
 * Arbeit.
 */
import type { AbsolutePath } from '../../shared/brands'
import { containsPath, type PathPlatform } from '../../shared/path-containment'
import type { Session } from '../../shared/session'
import type { Terminals } from '../terminal'
import { sessionsRun, type SessionParts } from './unclear-sessions'

interface FolderWorkParts extends Pick<SessionParts, 'claudeOn' | 'log'> {
  sessions: Omit<SessionParts['sessions'], 'openWindowSessions'> & {
    environmentSessions(environment: AbsolutePath, options: { fresh: boolean }): Promise<Session[]>
  }
  terminals: SessionParts['terminals'] &
    Pick<Terminals, 'anyStopping' | 'isStartingAt' | 'directTerminalsIn' | 'hasShellsIn'>
  nativeSessions: { inFolders: { runningIn(inside: (path: string) => boolean): number } }
  /** Die laufende Arbeit der Erweiterungen; sie nennt keinen Ordner und zählt darum für jeden. */
  contributions: { running(): number }
  /** Die Aufträge der Workflow-Läufe unterwegs; auch sie zählen für jeden Ordner. */
  workflowJobs(): number
  pathPlatform: PathPlatform
}

/** Arbeitet in diesem Ordner oder in einem Worktree seiner Umgebung noch etwas? */
export async function worksInFolder(parts: FolderWorkParts, folder: AbsolutePath): Promise<boolean> {
  const { sessions, terminals, nativeSessions, contributions, claudeOn, log } = parts
  const running = await sessionsRun(
    {
      ...{ terminals, claudeOn, log },
      sessions: { ...sessions, openWindowSessions: (options) => sessions.environmentSessions(folder, options) },
      environmentOpen: () => true
    },
    true
  )
  if (running) return true
  // Erst nach dem Warten: Inzwischen kann etwas begonnen haben.
  const inside = (path: string): boolean => containsPath(folder, path, parts.pathPlatform)
  return (
    terminals.anyStopping() ||
    terminals.isStartingAt(inside) ||
    terminals.hasShellsIn(inside) ||
    terminals.directTerminalsIn(inside).length > 0 ||
    nativeSessions.inFolders.runningIn(inside) > 0 ||
    contributions.running() > 0 ||
    parts.workflowJobs() > 0
  )
}
