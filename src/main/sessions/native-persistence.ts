import type { AbsolutePath } from '../../shared/brands'
import type { NativeReply } from '../ports/native-agent-provider'
import type { NativeEntry } from './native-store'

/** Sichert das Register. Nur erhaltene, noch nicht gesicherte Ereignisse
 * lösen eine Verlustwarnung aus. `write` erfährt, welche Einträge sich
 * geändert haben; ohne Angabe können es alle sein (remote-control/313). */
export function nativeCheckpoints(
  write: (changed?: ReadonlySet<NativeEntry>) => NativeReply<true>,
  changed: (root: AbsolutePath) => void
) {
  const pending = new Map<NativeEntry, number>()
  /** Was seit der letzten Sicherung anders ist; `undefined`: vielleicht alles. */
  let touched: Set<NativeEntry> | undefined = new Set()
  /** Ob seit der letzten vollständigen Sicherung nur einzelne Einträge geschrieben wurden. */
  let isPartial = false
  let revision = 0
  const failed = new Set<NativeEntry>()
  let timer: ReturnType<typeof setTimeout> | undefined

  /** `entry`: ein neues Ereignis darin · `own`: nur dieser Eintrag ist anders, ohne neues Ereignis · ohne beides: alles. */
  function save(later = false, entry?: NativeEntry, own = entry): NativeReply<true> {
    if (entry) pending.set(entry, ++revision)
    if (own) touched?.add(own)
    else touched = undefined
    if (later) {
      timer ??= setTimeout(store, 250)
      return { value: true }
    }
    return store()
  }
  function store(): NativeReply<true> {
    clearTimeout(timer)
    timer = undefined
    const result = write(touched)
    if ('value' in result) {
      isPartial = touched !== undefined
      touched = new Set()
    }
    const roots = new Set<AbsolutePath>()
    for (const item of pending.keys()) {
      if ('reason' in result) {
        if (!failed.has(item)) roots.add(item.environment)
        failed.add(item)
      } else if (failed.delete(item)) roots.add(item.environment)
    }
    if ('value' in result) pending.clear()
    for (const root of roots) changed(root)
    return result
  }
  /** Jede Änderung erhält eine eigene Nummer, auch weitere Textteile derselben Antwort. */
  function historyRevision(root?: AbsolutePath) {
    return [...pending]
      .filter(([entry]) => !root || entry.environment === root)
      .map(([, number]) => number)
      .join(',')
  }
  function outstanding(root?: AbsolutePath) {
    return root ? !!historyRevision(root) : pending.size > 0
  }
  function discard(entry: NativeEntry) {
    pending.delete(entry)
    touched = undefined
    failed.delete(entry)
    if (!pending.size) {
      clearTimeout(timer)
      timer = undefined
    }
  }
  function flushHistory(root?: AbsolutePath) {
    return !outstanding(root) || 'value' in store()
  }
  /** Schreibt wieder alles in eine Datei, wenn zuletzt nur einzelne Einträge dran waren: vor dem Ende. */
  function settle() {
    if (isPartial) save()
  }
  return {
    save,
    discard,
    flushHistory,
    settle,
    outstanding,
    historyRevision,
    unsaved: (entry: NativeEntry) => failed.has(entry)
  }
}
