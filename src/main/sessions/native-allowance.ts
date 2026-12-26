/** „Alles erlauben“ am gespeicherten Chat (remote-control/57); jeder Chat hat seine eigene Wahl, kein Zweig erbt sie. */
import type { NativeReply } from '../ports/native-agent-provider'
import type { NativeEntry } from './native-store'

export function lastingAllowance(entry: Pick<NativeEntry, 'allowsAll'>, save: () => NativeReply<true>) {
  return {
    on: () => !!entry.allowsAll,
    /** Scheitert das Speichern beim Einschalten, bleibt es aus; ausgeschaltet ist es in jedem Fall. */
    set(on: boolean): NativeReply<true> {
      if (on) entry.allowsAll = true
      else delete entry.allowsAll
      const saved = save()
      if (on && 'reason' in saved) delete entry.allowsAll
      return saved
    }
  }
}
