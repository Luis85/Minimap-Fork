import type { PreparedCall } from '../ports/agent-cli'
import type { AttachId, TerminalCommand } from '../ports/claude-cli'
import type { SessionId } from '../../shared/brands'

/** Die Session, wie `claude attach` oder ein direkter PTY-Befehl sie startet. */
export interface AttachTarget {
  environment?: import('../../shared/brands').AbsolutePath | undefined
  folderUse?: import('../ports/disposable').Disposable | undefined
  reservation?: import('./direct-commands').DirectCommand['reservation']
  instanceId?: string | undefined
  model?: string | undefined
  permission?: () => import('../../shared/failure').Failure | undefined
  id: SessionId
  attachId?: AttachId | undefined
  /** Direkter Befehl für Anbieter ohne Hintergrund-Attach. */
  command?: TerminalCommand | undefined
  /** Der vorbereitete Aufruf von `claude attach` (`CliCalls.prepare`, cli-aufrufe/52); ein direkter Befehl hat keinen. */
  prepared?: PreparedCall | undefined
  /** Ermittelt nach dem Start einer neuen direkten PTY-Session die echte Session-ID beim Anbieter. */
  discoverSessionId?: ((output?: string) => Promise<SessionId | undefined>) | undefined
  onDiscovered?: ((sessionId: SessionId) => void) | undefined
  cwd: string
}
