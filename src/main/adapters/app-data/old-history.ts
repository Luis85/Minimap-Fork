/** Liest den Bestand vor dem Umzug (remote-control/375): alle Chats in einer Datei, daneben Ende, Wahl und Gerät. */
import { createHash } from 'node:crypto'
import { APP_FILES, type AppData } from '../../ports/app-data'
import type { Logger } from '../../ports/logger'
import type { NativeReply } from '../../ports/native-agent-provider'
import type { NativeEntry } from '../../ports/native-history'
import { restoreAllowedBy } from './native-allowed-by'
import { decodeNative } from './native-history'
import { markOf, withTail, type Row } from './native-history-tail'
import { restoreOwnerOptions } from './native-owner-options'

export interface OldChat {
  entry: NativeEntry
  /** Ändert sich, sobald eine ältere App an diesem Chat weiterarbeitet. */
  mark: string
}

/** Wo die beiden Dateien liegen; `file` nennt den Pfad einer Datei im Profil. */
export const oldChatFiles = (file: (name: string) => string) => ({
  whole: file(APP_FILES.nativeSessions),
  tail: file(APP_FILES.nativeSessionsTail)
})

/** Die große Datei samt ihrem Ende; passt das Ende nicht, gilt die große allein. `content` ist, woraus die Chats stammen. */
function withEnd(whole: unknown, data: Pick<AppData, 'read'>, log?: Pick<Logger, 'error'>) {
  const end = data.read(APP_FILES.nativeSessionsTail)
  const joined = end.ok ? withTail(whole, end.value) : { reason: end.reason }
  const chats = joined && 'value' in joined ? decodeNative(joined.value) : joined
  if (joined && 'value' in joined && chats && 'value' in chats) return { chats, content: joined.value }
  // Die große Datei gilt weiter; ohne diese Zeile wüsste niemand, warum die letzten Minuten fehlen.
  if (chats && 'reason' in chats) log?.error('native-history.tail-ignored', chats.reason)
  return { chats: decodeNative(whole), content: whole }
}

export function readOldChats(data: Pick<AppData, 'read'>, log?: Pick<Logger, 'error'>): NativeReply<OldChat[]> {
  const read = data.read(APP_FILES.nativeSessions)
  if (!read.ok) return { reason: read.reason === 'io' ? 'storage' : read.reason }
  const { chats, content } = withEnd(read.value, data, log)
  if ('reason' in chats) return chats
  restoreOwnerOptions(data, chats.value)
  restoreAllowedBy(data, chats.value)
  // `decodeNative` behält Zahl und Reihenfolge der Einträge.
  const rows = (content as { entries: Row[] } | undefined)?.entries ?? []
  // Wahl und Gerät stehen in eigenen Dateien und gehören trotzdem dazu.
  const marked = (entry: NativeEntry, row: Row): string =>
    createHash('sha256')
      .update(JSON.stringify([markOf([row]), entry.ownerOptions, entry.allowedBy]))
      .digest('hex')
  return { value: chats.value.map((entry, index) => ({ entry, mark: marked(entry, rows[index]!) })) }
}
