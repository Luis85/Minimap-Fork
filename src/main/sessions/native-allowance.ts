/** „Alles erlauben“ am gespeicherten Chat (remote-control/57); jeder Chat hat seine eigene Wahl, kein Zweig erbt sie. */
import type { NativeReply } from '../ports/native-agent-provider'
import type { NativeEntry } from './native-store'
import { unaskedActions } from './native-unasked'

function lastingAllowance(entry: Pick<NativeEntry, 'allowsAll' | 'allowedBy'>, save: () => NativeReply<true>) {
  return {
    on: () => !!entry.allowsAll,
    /** Das Gerät, das es einschaltete; am Rechner keines. */
    by: () => entry.allowedBy,
    /** Scheitert das Speichern beim Einschalten, bleibt es, wie es war; ausgeschaltet ist es in jedem Fall. */
    set(on: boolean, by?: string): NativeReply<true> {
      const { allowsAll, allowedBy } = entry
      delete entry.allowedBy
      if (on) entry.allowsAll = true
      else delete entry.allowsAll
      if (on && by !== undefined) entry.allowedBy = by
      const saved = save()
      if (on && 'reason' in saved) {
        if (!allowsAll) delete entry.allowsAll
        if (allowedBy === undefined) delete entry.allowedBy
        else entry.allowedBy = allowedBy
      }
      return saved
    }
  }
}

/** Was in diesem Chat ohne Rückfrage geht: das Erlaubte des Nutzers und das, was Minimap selbst prüft; dazu, was unbeantwortet blieb. */
export const nativeAllowances = (
  entry: NativeEntry,
  save: () => NativeReply<true>,
  files: Parameters<typeof unaskedActions>[1]
) => ({
  lasting: lastingAllowance(entry, save),
  unasked: unaskedActions(entry, files),
  unanswered(run: string) {
    entry.unanswered = run
    save()
  }
})
