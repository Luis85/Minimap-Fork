import type { AbsolutePath } from '../../shared/brands'
import type { NativeReply } from '../ports/native-agent-provider'
import type { NativeEntry } from './native-store'

/** `later`: gesammelt nach kurzer Frist · `event`: Es kam ein Ereignis dazu, dessen Verlust der Nutzer erfahren soll. */
interface SaveOptions {
  later?: boolean
  event?: boolean
}
export type SaveEntry = (entry: NativeEntry, options?: SaveOptions) => NativeReply<true>

/** Nach einem gescheiterten Schreiben; der Abstand verdoppelt sich, bis es gelingt. */
const FIRST_RETRY_MS = 250
const LONGEST_RETRY_MS = 60_000

/**
 * Sichert je Chat (remote-control/375): Eine Änderung schreibt nur ihren Chat, und ein Chat, der sich nicht schreiben
 * lässt, hält keinen anderen auf. Er bleibt vorgemerkt, bis es gelingt. Nur erhaltene, noch nicht gesicherte Ereignisse
 * lösen eine Verlustwarnung aus. Nach jedem Scheitern sichert sie von selbst noch einmal: Nimmt der Aufrufer eine
 * abgelehnte Nachricht, Post oder Erlaubnis zurück, steht danach auch auf der Platte nichts mehr davon.
 */
export function nativeCheckpoints(
  write: (entry: NativeEntry) => NativeReply<true>,
  changed: (root: AbsolutePath) => void
) {
  /** Chats mit ungesicherten Ereignissen, je mit der Nummer des jüngsten. */
  const pending = new Map<NativeEntry, number>()
  /** Chats, deren Datei hinter dem Speicher zurückliegt, auch ohne neues Ereignis. */
  const waiting = new Set<NativeEntry>()
  const failed = new Set<NativeEntry>()
  let revision = 0
  let timer: ReturnType<typeof setTimeout> | undefined
  let retry: ReturnType<typeof setTimeout> | undefined
  let pause = FIRST_RETRY_MS
  let isOver = false

  const save: SaveEntry = (entry, { later = false, event = false } = {}) => {
    if (event) pending.set(entry, ++revision)
    waiting.add(entry)
    if (later) {
      timer ??= setTimeout(() => store(), 250)
      return { value: true }
    }
    const saved = store([entry])
    // Geht es wieder, holt das auch nach, was vorher scheiterte.
    if ('value' in saved && failed.size) store([...failed])
    return saved
  }
  /** Merkt sich, ob der Chat jetzt dasteht; `true`, wenn sich damit die Warnung zu ihm ändert. */
  function settled(entry: NativeEntry, isSaved: boolean): boolean {
    if (isSaved) {
      waiting.delete(entry)
      pending.delete(entry)
      return failed.delete(entry)
    }
    if (!pending.has(entry) || failed.has(entry)) return false
    failed.add(entry)
    return true
  }
  /** Schreibt diese Chats, ohne Angabe alle vorgemerkten; der Grund des ersten, der scheitert. */
  function store(entries: readonly NativeEntry[] = stopTimer()): NativeReply<true> {
    let result: NativeReply<true> = { value: true }
    const roots = new Set<AbsolutePath>()
    for (const entry of entries) {
      const saved = write(entry)
      if ('reason' in saved && 'value' in result) result = saved
      if (settled(entry, 'value' in saved)) roots.add(entry.environment)
    }
    for (const root of roots) changed(root)
    if ('reason' in result) again()
    return result
  }
  /** Eigene Uhr: Ein Chat, der sich nicht schreiben lässt, verzögert keinen anderen. */
  function again(): void {
    if (retry || isOver) return
    retry = setTimeout(() => {
      retry = undefined
      if ('value' in store()) pause = FIRST_RETRY_MS
    }, pause)
    pause = Math.min(pause * 2, LONGEST_RETRY_MS)
  }
  function stopTimer(): NativeEntry[] {
    clearTimeout(timer)
    timer = undefined
    return [...waiting]
  }
  /** Mehrere Chats, die zusammengehören. Scheitert einer, schreibt die nächste Sicherung alle noch einmal: Der Aufrufer nimmt sie zurück. */
  function saveAll(entries: readonly NativeEntry[]): NativeReply<true> {
    const saved = store(entries)
    if ('value' in saved) return saved
    for (const entry of entries) waiting.add(entry)
    return saved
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
  /** Der Chat ist weg: Nichts davon wird mehr geschrieben. */
  function discard(entry: NativeEntry) {
    pending.delete(entry)
    waiting.delete(entry)
    failed.delete(entry)
    if (!waiting.size) stopTimer()
  }
  /** Schreibt, was noch aussteht; `false`: In diesem Ordner fehlen danach noch Ereignisse. */
  function flushHistory(root?: AbsolutePath) {
    if (waiting.size) store()
    return !outstanding(root)
  }
  /** Ein letztes Mal schreiben, dann läuft keine Uhr mehr: Nach dem Ende nimmt niemand mehr etwas an. */
  function dispose(): void {
    isOver = true
    clearTimeout(retry)
    flushHistory()
  }
  return {
    save,
    saveAll,
    dispose,
    discard,
    flushHistory,
    outstanding,
    historyRevision,
    unsaved: (entry: NativeEntry) => failed.has(entry)
  }
}
