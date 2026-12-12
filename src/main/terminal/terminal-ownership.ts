import type { SessionId } from '../../shared/brands'
import type { SessionAccess } from '../../shared/sessions/session-access'
import { isChanging, writersOf } from '../../shared/sessions/session-access-queries'
import { createSessionOwnership, type WriterLease } from '../providers'

/** Innerhalb des Terminalwegs entscheidet weiter nextAccess über Fenster, Mitwarten und das letzte Prozessende. */
export function terminalOwnership(state: () => SessionAccess, ownership = createSessionOwnership()) {
  const held = new Map<SessionId, WriterLease>()
  function enter(id: SessionId) {
    if (held.has(id)) return true
    const lease = ownership.reserve(id)
    if (!lease) return false
    held.set(id, lease)
    return true
  }
  function reconcile() {
    if (!held.size) return
    const current = state()
    const waiting = new Set(Object.values(current.attaching).map((item) => item.sessionId))
    for (const [id, lease] of held) {
      if (waiting.has(id) || id in current.reserved || id in current.renaming) continue
      if (isChanging(current, id) || writersOf(current, id)) continue
      held.delete(id)
      lease.release(true)
    }
  }
  async function withBackgroundLease<T>(id: SessionId, work: () => Promise<T>): Promise<T | undefined> {
    if (writersOf(state(), id)) return
    const lease = ownership.reserve(id)
    if (!lease) return
    try {
      return await work()
    } finally {
      lease.release(true)
    }
  }
  return { enter, reconcile, withBackgroundLease }
}
