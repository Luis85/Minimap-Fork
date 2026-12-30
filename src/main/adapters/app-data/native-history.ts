import { lastKnown } from '../../../shared/sessions/native-context-usage'
import { restoredCompactions } from '../../../shared/sessions/native-compaction'
import type { NativeSnapshot } from '../../../shared/sessions/native-session'
import { renameStoredProfiles } from '../../../shared/sessions/native-values'
import * as v from 'valibot'
import { APP_FILES, type AppData } from '../../ports/app-data'
import { writeFailure } from '../../ports/stored-content'
import { nativeHistoryEntry, type NativeEntry, type NativeHistory } from '../../ports/native-history'
import type { NativeReply } from '../../ports/native-agent-provider'
import { commandReceiptsFile } from './native-command-receipts'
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

export function nativeStore(data: Pick<AppData, 'read'>): NativeReply<NativeEntry[]> {
  const read = data.read(APP_FILES.nativeSessions)
  if (!read.ok) return { reason: read.reason === 'io' ? 'storage' : read.reason }
  return decodeNative(read.value)
}

/** Ein wartender Stand ohne `files` seiner Anfragen: Das strenge Schema älterer Fassungen hielte sonst alles für kaputt. */
function storedSnapshot(snapshot: NativeSnapshot): NativeSnapshot {
  if (snapshot.phase !== 'active') return snapshot
  return { ...snapshot, pending: snapshot.pending.map(({ files: _files, ...request }) => request) }
}

export function saveNative(data: Pick<AppData, 'update'>, entries: NativeEntry[]): NativeReply<true> {
  // Die Besitzerwahl und die Startbelege liegen getrennt. Das alte Schema kennt beide Felder nicht.
  const stored = entries.map(({ ownerOptions: _own, commandReceipts: _receipts, conversation, ...entry }) => ({
    ...entry,
    conversation: { ...conversation, snapshot: storedSnapshot(conversation.snapshot) }
  }))
  const failure = writeFailure(data.update(APP_FILES.nativeSessions, () => ({ format: 1, entries: stored })))
  if (!failure) return { value: true }
  return { reason: failure === 'io' ? 'storage' : failure }
}

export function jsonNativeHistory(data: Pick<AppData, 'read' | 'update'>): NativeHistory {
  const owners = ownerOptionsFile(data)
  const receipts = commandReceiptsFile(data)
  return {
    load() {
      const read = nativeStore(data)
      if ('value' in read) {
        owners.restore(read.value)
        receipts.restore(read.value)
      }
      return read
    },
    // Zuerst die Belege und die Wahl: Endet Minimap dazwischen, gilt sie schon, und der Auftrag dazu fehlt nur im Verlauf.
    replace(entries) {
      const proof = receipts.save(entries)
      if ('reason' in proof) return proof
      const kept = owners.save(entries)
      return 'reason' in kept ? kept : saveNative(data, entries)
    }
  }
}
