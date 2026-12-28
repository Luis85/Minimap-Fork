/**
 * Hält vorbereitete direkte PTY-Befehle (für Anbieter ohne Hintergrund-Attach)
 * zwischen Start/Fortsetzen und dem anschließenden `terminal.attach` des
 * reservierenden Fensters, nach der Kennung seiner Verbindung (architecture/112).
 */
import type { ConnectionId, SessionId } from '../../shared/brands'
import type { Disposable } from '../ports/disposable'
import { RECONNECT_WITHIN_MS } from '../../shared/terminal/terminal-lifecycle'
import type { TerminalCommand } from '../ports/agent-provider'

export interface DirectCommand {
  readonly reservation?: Disposable & {
    current(): boolean
    take(): Disposable | undefined
    started(live: boolean): void
  }
  readonly command: TerminalCommand
  readonly instanceId?: string | undefined
  readonly cwd: string
  readonly discoverSessionId?: ((output?: string) => Promise<SessionId | undefined>) | undefined
}

export function createDirectCommands(expire: (id: SessionId, owner: ConnectionId) => void = () => {}) {
  const entries = new Map<
    SessionId,
    { command: DirectCommand; owner: ConnectionId; timer?: ReturnType<typeof setTimeout> }
  >()
  function remove(id: SessionId, owner?: ConnectionId) {
    const entry = entries.get(id)
    if (!entry || (owner !== undefined && entry.owner !== owner)) return
    entries.delete(id)
    clearTimeout(entry.timer)
    return entry.command
  }
  return {
    set(id: SessionId, owner: ConnectionId, command: DirectCommand): void {
      remove(id)?.reservation?.dispose()
      if (!command.reservation) return void entries.set(id, { command, owner })
      const timer = setTimeout(() => {
        remove(id, owner)?.reservation?.dispose()
        expire(id, owner)
      }, RECONNECT_WITHIN_MS)
      entries.set(id, { command, owner, timer })
    },
    take: (id: SessionId, owner: ConnectionId) => remove(id, owner),
    clearForOwner(owner: ConnectionId): void {
      for (const id of entries.keys()) remove(id, owner)?.reservation?.dispose()
    }
  }
}
