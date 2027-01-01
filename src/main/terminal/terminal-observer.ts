import type { RuntimeParts } from './terminal-runtime'
import type { AbsolutePath, TerminalId, SessionId } from '../../shared/brands'
import type { WindowConnection } from '../ports/connection'
import type { RuntimeObserver } from '../ports/runtime-observer'

export interface TerminalObserver {
  trackSession?(entry: {
    terminalId: TerminalId
    environment: AbsolutePath
    cwd: string
    handle?: SessionId
    provider: string
    kind: 'shell' | 'terminal'
    owner: string
  }): {
    live(pid?: number): void
    end(result: 'ended' | 'unknown'): void
  }
  discovered?(id: SessionId, handle: SessionId): void
  sessionStarted?(id: SessionId, environment: string, cwd: string, provider?: string): void
  runtime?: RuntimeObserver | undefined
  runtimeEnvironment?(owner: WindowConnection): AbsolutePath | undefined
}

/** Ein sehr kurzer Prozess kann noch vor der Fortsetzung von „started“ enden.
 * Die Umgebung gehört zum Start, selbst wenn das Fenster später wechselt. */
export function observeTerminal(
  observer: TerminalObserver,
  owner: WindowConnection,
  id: TerminalId,
  parts?: Pick<RuntimeParts, 'direct' | 'shellInfo'> & { pty: Pick<RuntimeParts['pty'], 'pid'> }
) {
  const environment = observer.runtimeEnvironment?.(owner)
  const source = parts && terminalSource(parts)
  const registration =
    environment && source?.cwd
      ? observer.trackSession?.({ ...source, cwd: source.cwd, terminalId: id, environment, owner: owner.id })
      : undefined
  let outcome: 'ended' | 'unknown' | undefined
  let finish: ReturnType<RuntimeObserver> | undefined
  return {
    started(instanceId?: string) {
      registration?.live(parts?.pty.pid?.())
      finish = observer.runtime?.(id, environment, instanceId)
      if (outcome) finish?.(outcome)
    },
    ended(result: 'ended' | 'unknown') {
      registration?.end(result)
      if (outcome) return
      outcome = result
      finish?.(result)
    }
  }
}

/** Ein Attach zeigt nur eine schon laufende Session. Direktstarts und Shells gehören der App. */
function terminalSource({ direct, shellInfo }: Pick<RuntimeParts, 'direct' | 'shellInfo'>) {
  if (direct)
    return { kind: 'terminal' as const, provider: direct.instanceId ?? 'terminal', handle: direct.id, cwd: direct.cwd }
  if (!shellInfo) return
  const { agent, shell, sessionId, folder } = shellInfo
  return {
    kind: agent ? ('terminal' as const) : ('shell' as const),
    provider: agent ?? shell,
    ...(sessionId && { handle: sessionId }),
    cwd: folder
  }
}
