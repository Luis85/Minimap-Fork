/** Übergabebeleg für den ersten Auftrag. Der Text steht nur in der Chatdatei. */
import type { SessionId } from '../../shared/brands'
import type { NativeHistory, NativeEntry } from '../ports/native-history'
import type { NativeReply } from '../ports/native-agent-provider'
import type { SessionRecord } from '../../shared/sessions/session-record'

export function firstTurns(
  snapshot: () => { records: readonly SessionRecord[] },
  abandoned: (row: SessionRecord) => boolean,
  remove: (id: SessionId) => boolean
) {
  /** Nur aus einem früheren Kern. Ein anderer Prozess kann das Profil noch verwenden. */
  function recoverFirst(
    store: Pick<NativeHistory, 'remove' | 'fateOf'>,
    entries: NativeEntry[]
  ): NativeReply<NativeEntry[]> {
    const pending = snapshot().records.filter(
      (row) => row.kind === 'native' && row.origin.firstTurn === 'prepared' && !row.writer
    )
    if (!pending.length) return { value: entries }
    const hidden = new Set(pending.map((row) => row.id))
    const ids = new Set(pending.filter(abandoned).map((row) => row.id))
    const gone = entries.filter((entry) => ids.has(entry.conversation.snapshot.sessionId))
    if (gone.length) {
      const result = store.remove(gone.map((entry) => entry.conversation.snapshot.sessionId))
      if ('reason' in result) return result
    }
    for (const id of ids) if (store.fateOf(id) !== 'unreadable') remove(id)
    return { value: entries.filter((entry) => !hidden.has(entry.conversation.snapshot.sessionId)) }
  }
  return { recoverFirst }
}
