/**
 * Der Bestand vor dem Umzug (remote-control/375): alle Chats in einer Datei, ihr neues Ende daneben. Minimap liest ihn nur
 * noch, damit eine ältere App weiterarbeiten kann. Was der Nutzer löscht, verschwindet auch dort.
 */
import { readJsonFileChecked, writeJsonFiles } from './json-file'
import { markOf, withTail, type Row } from './native-history-tail'

export interface OldChatsJob {
  files: { whole: string; tail: string }
  ids: string[]
  retryBusy: boolean
}

type Stored = Record<string, unknown> & { entries: unknown[] }
const isStored = (value: unknown): value is Stored =>
  typeof value === 'object' && value !== null && 'entries' in value && Array.isArray(value.entries)

function idIn(entry: unknown): unknown {
  const { conversation } = entry as { conversation?: { snapshot?: { sessionId?: unknown } } }
  return conversation?.snapshot?.sessionId
}

/**
 * Der alte Bestand und sein Ende ohne diese Chats; `undefined`, wenn sich eines davon nicht lesen lässt. Alle anderen
 * Einträge bleiben, wie sie sind, auch die im Ende: In die große Datei übernommen brächten sie dort Felder ein, die eine
 * ältere App nicht kennt, und sie läse gar keinen Chat mehr. Ein passendes Ende bezieht sich danach auf den kürzeren Stand.
 */
export function withoutChats(
  whole: unknown,
  tail: unknown,
  ids: readonly string[]
): { whole: Stored; tail?: Stored } | undefined {
  const gone = new Set<unknown>(ids)
  const left = (stored: Stored, idOf: (entry: unknown) => unknown): Stored => ({
    ...stored,
    entries: stored.entries.filter((entry) => !gone.has(idOf(entry)))
  })
  const joined = withTail(whole, tail)
  if (!isStored(whole) || (joined && 'reason' in joined && joined.reason === 'corrupt')) return undefined
  const rest = left(whole, idIn)
  if (!isStored(tail)) return { whole: rest }
  const beside = left(tail, (row) => idIn((row as { entry?: unknown }).entry ?? {}))
  const isBased = joined !== undefined && 'value' in joined
  return { whole: rest, tail: isBased ? { ...beside, base: markOf(rest.entries as Row[]) } : beside }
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
    // Das Ende gehört zu genau diesem Stand: Endet Minimap dazwischen, fehlten einer älteren App die letzten Minuten.
    const tailFile = next.tail ? [[files.tail, { version: 1, ...next.tail }] as const] : []
    writeJsonFiles([[files.whole, next.whole], ...tailFile], options)
    return true
  } catch {
    return false
  }
}
