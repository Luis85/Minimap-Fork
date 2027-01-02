/**
 * Der Bestand vor dem Umzug (remote-control/375): alle Chats in einer Datei, ihr neues Ende daneben. Minimap liest ihn nur
 * noch, damit eine ältere App weiterarbeiten kann. Was der Nutzer löscht, verschwindet auch dort.
 */
import { createHash } from 'node:crypto'
import { lstatSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { readJsonFileChecked, writeJsonFile, writeJsonFiles } from './json-file'
import { markOf, withTail, type Row } from './native-history-tail'

export interface OldChatsJob {
  files: { whole: string; tail: string }
  ids: string[]
  retryBusy: boolean
}

type Stored = Record<string, unknown> & { entries: unknown[]; base?: unknown; version?: unknown }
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
  if (!joined || !beside.entries.length) return { whole: rest, tail: beside }
  const base = markOf(rest.entries as Row[])
  if ('value' in joined) return { whole: rest, tail: { ...beside, base } }
  // Ein bisher ignoriertes Ende könnte nach dem Kürzen zufällig passen. Ohne Basis bleibt es unbenutzt.
  return { whole: rest, tail: beside.base === base ? { ...beside, base: '' } : beside }
}

/** Steht einer dieser Chats im alten Bestand? Sonst bleibt der ganz unberührt. */
function holdsAny(whole: unknown, tail: unknown, ids: readonly string[]): boolean {
  if (!isStored(whole)) return true
  const text = JSON.stringify([whole.entries.map(idIn), tail])
  return ids.some((id) => text.includes(id))
}

/** Ohne Versionsfeld gilt Fassung 1. Unbekannte Fassungen bleiben auf beiden Seiten unberührt. */
function readable(file: string): Stored | undefined | false {
  const { value, corrupt } = readJsonFileChecked(file, { strictUtf8: true })
  if (!corrupt && value === undefined) return undefined
  if (corrupt || !isStored(value) || value['format'] !== 1 || (value.version !== undefined && value.version !== 1)) {
    return false
  }
  return value
}

/**
 * Eine leere Marke, ohne Chatinhalt, gilt nur für die gerade gekürzte Gesamtdatei und das noch nicht
 * ersetzte Ende. Ein fremdes, schon vorher überholtes Ende darf nie an eine neue Basis gebunden werden.
 * Anders als ein JSON-Entwurf muss die Marke den Neustart überdauern (remote-control/490).
 */
function pending(file: string, whole: Stored, tail: Stored): string {
  const stamp = createHash('sha256')
  for (const { entries, ...fields } of [whole, tail]) {
    stamp.update(JSON.stringify(fields)).update('[')
    for (const row of entries) stamp.update(JSON.stringify(row)).update('\n')
    stamp.update(']')
  }
  return `${file}.${stamp.digest('hex')}.pending`
}

function isEmptyMarker(path: string): boolean {
  const stat = lstatSync(path, { throwIfNoEntry: false })
  return stat?.isFile() === true && stat.size === 0
}

/** Nach einem Abbruch vor dem ersten Ersetzen kann dieselbe Marke schon vorliegen. */
function createMarker(path: string): void {
  try {
    writeFileSync(path, '', { flag: 'wx', flush: true })
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'EEXIST' && isEmptyMarker(path)) return
    throw error
  }
}

function markers(file: string): string[] {
  const prefix = basename(file) + '.'
  return readdirSync(dirname(file)).filter(
    (name) => name.startsWith(prefix) && /^[a-f0-9]{64}\.pending$/.test(name.slice(prefix.length))
  )
}

/** Zuerst ein unterbrochenes Ersetzen abschließen, auch wenn der gelöschte Chat schon fehlt. */
function complete(file: string, whole: Stored, tail: Stored, retryBusy: boolean, marks: string[]): Stored | false {
  if (!marks.length) return tail
  const marker = pending(file, whole, tail)
  if (!marks.includes(basename(marker))) return tail
  if (!isEmptyMarker(marker)) return false
  const next = { ...tail, base: markOf(whole.entries as Row[]) }
  writeJsonFile(file, { version: 1, ...next }, { retryBusy, compact: true })
  rmSync(marker, { force: true })
  return next
}

function removeChats({ files, ids, retryBusy }: OldChatsJob, whole: Stored, tail: Stored | undefined): boolean {
  const options = { retryBusy, compact: true }
  if (!holdsAny(whole, tail, ids)) return true
  const next = withoutChats(whole, tail, ids)
  if (!next) return false
  if (!tail || !next.tail) {
    writeJsonFile(files.whole, next.whole, options)
    return true
  }
  const pair = [
    [files.whole, next.whole],
    [files.tail, { version: 1, ...next.tail }]
  ] as const
  if (next.tail.base === tail.base || next.tail.base === '') {
    // Das Ende zuerst bereinigen, bevor es durch die kürzere Gesamtdatei gültig werden könnte.
    writeJsonFiles([pair[1], pair[0]], options)
    return true
  }
  // Zuerst den gelöschten Chat auch aus dem Ende nehmen. Selbst nach einem Abbruch
  // und einer anderen Löschanfrage darf seine letzte Runde nie wieder auftauchen.
  const cleaned = { ...next.tail, base: tail.base }
  if (cleaned.entries.length !== tail.entries.length) writeJsonFile(files.tail, { version: 1, ...cleaned }, options)
  const marker = pending(files.tail, next.whole, cleaned)
  writeJsonFiles(pair, { ...options, beforeReplace: () => createMarker(marker) })
  rmSync(marker, { force: true })
  return true
}

/** Läuft im eigenen Thread. `false`: Es steht dort vielleicht noch etwas, der nächste Start versucht es wieder. */
export function dropOldChats(job: OldChatsJob): boolean {
  const { files, retryBusy } = job
  try {
    const whole = readable(files.whole)
    const end = readable(files.tail)
    if (whole === false || end === false) return false
    if (!whole) return !end
    const marks = end ? markers(files.tail) : []
    const tail = end && complete(files.tail, whole, withoutVersion(end), retryBusy, marks)
    if (tail === false || !removeChats(job, whole, tail)) return false
    // Erst jetzt sind übrige Marken verwaist. Vorher kann die Wiederholung noch eine davon brauchen.
    for (const name of marks) {
      const path = join(dirname(files.tail), name)
      if (isEmptyMarker(path)) rmSync(path, { force: true })
    }
    return true
  } catch {
    return false
  }
}

function withoutVersion(stored: Stored): Stored {
  const { version: _version, ...tail } = stored
  return tail
}
