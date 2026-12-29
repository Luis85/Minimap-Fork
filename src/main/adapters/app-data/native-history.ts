import { lastKnown } from '../../../shared/sessions/native-context-usage'
import { restoredCompactions } from '../../../shared/sessions/native-compaction'
import type { NativeSnapshot } from '../../../shared/sessions/native-session'
import { renameStoredProfiles } from '../../../shared/sessions/native-values'
import * as v from 'valibot'
import { APP_FILES, type AppData, type AppFile } from '../../ports/app-data'
import type { Logger } from '../../ports/logger'
import { writeFailure } from '../../ports/stored-content'
import { nativeHistoryEntry, type NativeEntry, type NativeHistory } from '../../ports/native-history'
import type { NativeReply } from '../../ports/native-agent-provider'
import { createTail, withTail, type StoredEntry } from './native-history-tail'
import { joinedHistory } from './native-history-text'
import { allowedByFile } from './native-allowed-by'
import { ownerOptionsFile } from './native-owner-options'

const file = v.strictObject({ format: v.literal(1), entries: v.array(nativeHistoryEntry) })
const newer = v.object({ format: v.pipe(v.number(), v.minValue(2)) })

function validHistory({ snapshot, history }: NativeEntry['conversation']) {
  let previous = 0
  const commands = new Set<string>()
  for (const turn of history) {
    if (commands.has(turn.commandId)) return false
    commands.add(turn.commandId)
    for (const event of turn.events) {
      if (event.sessionId !== snapshot.sessionId || event.sequence <= previous || event.sequence > snapshot.sequence)
        return false
      previous = event.sequence
    }
  }
  return true
}
function consistent(entries: NativeEntry[]) {
  const ids = new Set<string>()
  for (const item of entries) {
    const { snapshot } = item.conversation
    if (ids.has(snapshot.sessionId) || (!item.folder && item.environment !== item.cwd)) return false
    ids.add(snapshot.sessionId)
    if (!validHistory(item.conversation)) return false
  }
  return true
}

export function decodeNative(value: unknown): NativeReply<NativeEntry[]> {
  if (value === undefined) return { value: [] }
  if (v.is(newer, value)) return { reason: 'unsupported-version' }
  // Die alten Kennungen `edit` und `bypass` lesen sich als `workspace` und `full` (cli-aufrufe/28).
  const parsed = v.safeParse(file, renameStoredProfiles(value))
  if (!parsed.success || !consistent(parsed.output.entries)) return { reason: 'corrupt' }
  // Nach dem Neustart ist keine gespeicherte Messung mehr aktuell.
  for (const item of parsed.output.entries) {
    const { conversation } = item
    if (conversation.snapshot.contextUsage)
      conversation.snapshot.contextUsage = lastKnown(conversation.snapshot.contextUsage)
    // Einen offenen Auftrag zur Verdichtung bestätigt nach dem Neustart niemand mehr.
    if (item.compactions) item.compactions = restoredCompactions(item.compactions, Date.now())
  }
  return { value: parsed.output.entries }
}

/** Ein wartender Stand ohne `files` seiner Anfragen: Das strenge Schema älterer Fassungen hielte sonst alles für kaputt. */
function storedSnapshot(snapshot: NativeSnapshot): NativeSnapshot {
  if (snapshot.phase !== 'active') return snapshot
  return { ...snapshot, pending: snapshot.pending.map(({ files: _files, ...request }) => request) }
}

function save(data: Pick<AppData, 'update'>, file: AppFile, content: unknown): NativeReply<true> {
  const failure = writeFailure(data.update(file, () => content))
  if (!failure) return { value: true }
  return { reason: failure === 'io' ? 'storage' : failure }
}

/** Ohne `ownerOptions` und `allowedBy`: Sie stehen in eigenen Dateien, das strenge Schema älterer Fassungen kennt sie nicht. */
const withoutOwners = (entries: readonly NativeEntry[]): StoredEntry[] =>
  entries.map(({ ownerOptions: _own, allowedBy: _by, conversation, ...entry }) => ({
    ...entry,
    conversation: {
      ...conversation,
      snapshot: storedSnapshot(conversation.snapshot),
      history: joinedHistory(conversation.history)
    }
  }))

/** Die Verläufe in ihrer Datei und, was seit deren letzter Fassung dazukam, in einer kleinen daneben (`native-history-tail.ts`). */
export function jsonNativeHistory(
  data: Pick<AppData, 'read' | 'update'>,
  log?: Pick<Logger, 'error'>,
  now?: () => number
): NativeHistory {
  const besides = [ownerOptionsFile(data), allowedByFile(data)]
  const tail = createTail(now)
  /** Ob in der kleinen Datei etwas stehen kann. */
  let isTailed = true

  function stored(): NativeReply<NativeEntry[]> {
    const read = data.read(APP_FILES.nativeSessions)
    if (!read.ok) return { reason: read.reason === 'io' ? 'storage' : read.reason }
    const end = data.read(APP_FILES.nativeSessionsTail)
    const joined = end.ok ? withTail(read.value, end.value) : { reason: end.reason }
    const whole = joined && 'value' in joined ? decodeNative(joined.value) : joined
    if (whole && 'value' in whole) {
      // Nach einem Abbruch steht so gleich wieder alles in der großen Datei, auch für eine ältere App. Scheitert das,
      // gelten beide Dateien weiter wie zuvor.
      saveAll(withoutOwners(whole.value))
      return whole
    }
    // Die große Datei gilt weiter; ohne diese Zeile wüsste niemand, warum die letzten Minuten fehlen.
    if (whole) log?.error('native-history.tail-ignored', whole.reason)
    return decodeNative(read.value)
  }

  /** Zuerst die große Datei: Danach passt das Ende nicht mehr dazu und zählt nicht, auch wenn Minimap gleich abbricht. */
  function saveAll(entries: StoredEntry[]): NativeReply<true> {
    tail.forget()
    const saved = save(data, APP_FILES.nativeSessions, { format: 1, entries })
    if ('reason' in saved) return saved
    tail.follows(entries)
    // Darin stünde sonst weiter, was der Nutzer gelöscht hat.
    if (isTailed) isTailed = 'reason' in save(data, APP_FILES.nativeSessionsTail, { format: 1, base: '', entries: [] })
    return saved
  }

  return {
    load() {
      const read = stored()
      if ('value' in read) for (const beside of besides) beside.restore(read.value)
      return read
    },
    // Zuerst Wahl und Gerät: Endet Minimap dazwischen, gelten sie schon, und der Auftrag dazu fehlt nur im Verlauf.
    replace(entries, changed) {
      for (const beside of besides) {
        const kept = beside.save(entries)
        if ('reason' in kept) return kept
      }
      const rows = withoutOwners(entries)
      const end =
        changed &&
        tail.of(
          rows,
          Array.from(changed, (entry) => entry.conversation.snapshot.sessionId)
        )
      if (!end) return saveAll(rows)
      isTailed = true
      return save(data, APP_FILES.nativeSessionsTail, end)
    }
  }
}
