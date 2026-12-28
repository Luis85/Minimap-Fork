import type { SessionId } from '../../shared/brands'
import type { SessionAccess, AccessEffect, AccessEvent } from '../../shared/sessions/session-access'
import { isChanging, writersOf } from '../../shared/sessions/session-access-queries'
import type { SessionOwnership, WriterLease } from '../providers'

/** Innerhalb des Terminalwegs entscheidet weiter nextAccess über Fenster, Mitwarten und das letzte Prozessende. */
export function terminalOwnership(state: () => SessionAccess, ownership: SessionOwnership) {
  const held = new Map<SessionId, WriterLease>()
  function enter(id: SessionId, transfer?: WriterLease) {
    const existing = held.get(id)
    if (existing) return !transfer && existing.current()
    if (transfer && !transfer.current()) return false
    // Nach /clear wartet nextAccess auf das Ende des alten PTY. Beide Kennungen teilen bis dahin den Zaun.
    for (const [previous, active] of held) {
      if (ownership.sameSession(previous, id) && active.current()) {
        if (transfer) return false
        held.set(id, active)
        return true
      }
    }
    const lease = transfer ?? ownership.reserve(id, 'terminal')
    if (!lease) return false
    held.set(id, lease)
    return true
  }
  function reconcile() {
    if (!held.size) return
    const current = state()
    const waiting = new Set(Object.values(current.attaching).map((item) => item.sessionId))
    for (const [id, lease] of held) {
      if (waiting.has(id) || id in current.reserved || id in current.typing) continue
      if (isChanging(current, id) || writersOf(current, id)) continue
      held.delete(id)
      if (![...held.values()].includes(lease)) lease.release(true)
    }
  }
  async function withBackgroundLease<T>(id: SessionId, work: () => Promise<T>): Promise<T | undefined> {
    if (writersOf(state(), id)) return
    const lease = ownership.reserve(id, 'terminal')
    if (!lease) return
    try {
      return await work()
    } finally {
      lease.release(true)
    }
  }
  const currentWriter = (id: SessionId) => held.get(id)?.current() === true
  return { enter, reconcile, withBackgroundLease, currentWriter }
}

export function typingAccess(
  mayEnter: (id: SessionId) => boolean,
  dispatch: (event: AccessEvent) => readonly AccessEffect[]
) {
  return {
    /** Automatische Anweisung und Umbenennen schließen einander aus. */
    beginPrompt(sessionId: SessionId): boolean {
      return (
        mayEnter(sessionId) &&
        !dispatch({ type: 'prompt-begin', sessionId }).some((effect) => effect.kind === 'prompt-refused')
      )
    },
    endPrompt(sessionId: SessionId): void {
      dispatch({ type: 'prompt-done', sessionId })
    },
    beginRename(sessionId: SessionId): boolean {
      return (
        mayEnter(sessionId) &&
        !dispatch({ type: 'rename-begin', sessionId }).some((effect) => effect.kind === 'rename-refused')
      )
    },
    endRename(sessionId: SessionId): void {
      dispatch({ type: 'rename-done', sessionId })
    }
  }
}
