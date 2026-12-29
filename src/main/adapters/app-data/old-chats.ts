/**
 * Der Bestand vor dem Umzug (remote-control/375): alle Chats in einer Datei, ihr neues Ende daneben. Minimap liest ihn nur
 * noch, damit eine ältere App weiterarbeiten kann. Was der Nutzer löscht, verschwindet auch dort.
 */
import { readJsonFileChecked, writeJsonFile } from './json-file'
import { decodeNative } from './native-history'
import { withTail } from './native-history-tail'

export interface OldChatsJob {
  files: { whole: string; tail: string }
  ids: string[]
  retryBusy: boolean
}

type Stored = Record<string, unknown> & { entries: unknown[] }
const EMPTY_TAIL: Stored = { format: 1, base: '', entries: [] }
const isStored = (value: unknown): value is Stored =>
  typeof value === 'object' && value !== null && 'entries' in value && Array.isArray(value.entries)

function idIn(entry: unknown): unknown {
  const { conversation } = entry as { conversation?: { snapshot?: { sessionId?: unknown } } }
  return conversation?.snapshot?.sessionId
}

/**
 * Der alte Bestand und sein Ende ohne diese Chats; `undefined`, wenn sich eines davon nicht lesen lässt. Ein passendes
 * Ende geht in die große Datei ein. Eines, das nicht zählt, bleibt daneben stehen: Darin kann etwas sein, das sonst
 * nirgends steht.
 */
export function withoutChats(
  whole: unknown,
  tail: unknown,
  ids: readonly string[]
): { whole: Stored; tail: Stored } | undefined {
  const gone = new Set<unknown>(ids)
  const left = (stored: Stored, idOf: (entry: unknown) => unknown): Stored => ({
    ...stored,
    entries: stored.entries.filter((entry) => !gone.has(idOf(entry)))
  })
  const joined = withTail(whole, tail)
  if (joined && 'reason' in joined && joined.reason === 'corrupt') return undefined
  if (joined && 'value' in joined && isStored(joined.value) && 'value' in decodeNative(joined.value))
    return { whole: left(joined.value, idIn), tail: EMPTY_TAIL }
  if (!isStored(whole)) return undefined
  const beside = isStored(tail) ? left(tail, (row) => idIn((row as { entry?: unknown }).entry ?? {})) : EMPTY_TAIL
  return { whole: left(whole, idIn), tail: beside }
}

/** Steht einer dieser Chats im alten Bestand? Sonst bleibt der ganz unberührt. */
function holdsAny(whole: unknown, tail: unknown, ids: readonly string[]): boolean {
  if (!isStored(whole)) return true
  const text = JSON.stringify([whole.entries.map(idIn), tail])
  return ids.some((id) => text.includes(id))
}

/** Läuft im eigenen Thread. `false`: Es steht dort vielleicht noch etwas, der nächste Start versucht es wieder. */
export function dropOldChats({ files, ids, retryBusy }: OldChatsJob): boolean {
  const options = { retryBusy, compact: true }
  try {
    const whole = readJsonFileChecked(files.whole)
    // Eine kaputte Datei bleibt, wie sie ist, auch das Ende: Minimap überschreibt sie nie.
    if (whole.corrupt) return false
    if (whole.value === undefined) return true
    const end = readJsonFileChecked(files.tail)
    if (end.corrupt) return false
    const { version: _version, ...tail } = (end.value ?? {}) as Record<string, unknown>
    if (!holdsAny(whole.value, tail, ids)) return true
    const next = withoutChats(whole.value, Object.keys(tail).length ? tail : undefined, ids)
    if (!next) return false
    writeJsonFile(files.whole, next.whole, options)
    writeJsonFile(files.tail, { version: 1, ...next.tail }, options)
    return true
  } catch {
    return false
  }
}
