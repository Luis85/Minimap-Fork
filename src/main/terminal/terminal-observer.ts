import type { SessionService } from '../sessions'
import type { RuntimeParts } from './terminal-runtime'
import type { AbsolutePath, TerminalId, SessionId } from '../../shared/brands'
import type { WindowConnection } from '../ports/connection'
import type { RuntimeObserver } from '../ports/runtime-observer'

export interface TerminalObserver {
  prepareSession?: SessionService['commands']['prepareTerminal'] | undefined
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
  parts?: RuntimeParts
) {
  const environment = observer.runtimeEnvironment?.(owner)
  const registration = parts && registerTerminal(observer, parts, id)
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

/** Eine angehängte CLI ist nur die Ansicht einer Session des Hintergrunddienstes. */
function registerTerminal(observer: TerminalObserver, parts: RuntimeParts, terminalId: TerminalId) {
  if (!observer.trackSession || (!parts.direct && !parts.shellInfo)) return
  const environment = observer.runtimeEnvironment?.(parts.owner)
  const cwd = parts.direct?.cwd ?? parts.shellInfo?.folder
  if (!environment || !cwd) return
  return observer.trackSession({
    terminalId,
    environment,
    cwd,
    owner: parts.owner.id,
    kind: parts.direct || parts.shellInfo?.agent ? 'terminal' : 'shell',
    provider: parts.direct?.instanceId ?? parts.shellInfo?.agent ?? parts.shellInfo?.shell ?? 'terminal',
    ...(parts.direct
      ? { handle: parts.direct.id }
      : parts.shellInfo?.sessionId
        ? { handle: parts.shellInfo.sessionId }
        : {})
  })
}
