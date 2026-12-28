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

interface Entry {
  command: DirectCommand
  owner: ConnectionId
  remaining: number
  clock?: { started: number; timer: ReturnType<typeof setTimeout> }
}

export function createDirectCommands(
  expire: (id: SessionId, owner: ConnectionId) => void = () => {},
  attaching: (id: SessionId, owner: ConnectionId) => boolean = () => false
) {
  const entries = new Map<SessionId, Entry>()

  /** Nur die Zeit außerhalb eigener Anhängeversuche zählt zur Frist. */
  function syncDeadline(id: SessionId): void {
    const entry = entries.get(id)
    if (!entry?.command.reservation) return
    const { owner, clock } = entry
    if (attaching(id, owner)) {
      if (clock) {
        clearTimeout(clock.timer)
        entry.remaining = Math.max(0, entry.remaining - (performance.now() - clock.started))
        delete entry.clock
      }
      return
    }
    if (clock) return
    const timer = setTimeout(() => {
      if (entries.get(id) !== entry) return
      remove(id, owner)?.reservation?.dispose()
      expire(id, owner)
    }, entry.remaining)
    entry.clock = { started: performance.now(), timer }
  }

  function remove(id: SessionId, owner?: ConnectionId) {
    const entry = entries.get(id)
    if (!entry || (owner !== undefined && entry.owner !== owner)) return
    entries.delete(id)
    clearTimeout(entry.clock?.timer)
    return entry.command
  }
  return {
    set(id: SessionId, owner: ConnectionId, command: DirectCommand): void {
      remove(id)?.reservation?.dispose()
      entries.set(id, { command, owner, remaining: RECONNECT_WITHIN_MS })
      syncDeadline(id)
    },
    syncDeadline,
    take: (id: SessionId, owner: ConnectionId) => remove(id, owner),
    clearForOwner(owner: ConnectionId): void {
      for (const id of entries.keys()) remove(id, owner)?.reservation?.dispose()
    }
  }
}
