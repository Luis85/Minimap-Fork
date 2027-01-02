/**
 * Die Startbelege eines Chats liegen neben seinem Verlauf. Das strenge Chatformat bleibt für ältere Fassungen lesbar.
 * Für dieselbe Kennung und Absendezeit müssen alle Belege übereinstimmen. Eine beschädigte Belegdatei bleibt unter anderem
 * Namen liegen (remote-control/568). Solange Belege nicht verfügbar sind, gilt der Ausgang älterer Aufträge ohne Beleg
 * als unklar.
 */
import * as v from 'valibot'
import { identifier } from '../../../shared/sessions/native-values'
import { APP_FILES, type AppData } from '../../ports/app-data'
import type { ChatFiles } from '../../ports/chat-files'
import type { NativeReply } from '../../ports/native-agent-provider'
import type { NativeEntry, StoredChatNotice } from '../../ports/native-history'
import { asideName, noticeOn } from './chat-reading'
import { chatName, idOf } from './chat-text'

const receipt = v.strictObject({
  commandId: identifier,
  submittedAt: v.pipe(v.number(), v.safeInteger(), v.minValue(0)),
  digest: v.pipe(v.string(), v.regex(/^[a-f0-9]{64}$/))
})
const single = v.strictObject({ format: v.literal(1), rows: v.array(receipt) })
const shared = v.strictObject({ format: v.literal(1), sessions: v.record(v.string(), v.array(receipt)) })
const newer = v.object({ format: v.pipe(v.number(), v.minValue(2)) })
type Rows = v.InferOutput<typeof single>['rows']
type Legacy = v.InferOutput<typeof shared>['sessions']

function readLegacy(data: Pick<AppData, 'read'>): NativeReply<Legacy> {
  const read = data.read(APP_FILES.nativeCommandReceipts)
  if (!read.ok) return { reason: read.reason === 'io' ? 'storage' : read.reason }
  if (read.value === undefined) return { value: {} }
  if (v.is(newer, read.value)) return { reason: 'unsupported-version' }
  const parsed = v.safeParse(shared, read.value)
  return parsed.success ? { value: parsed.output.sessions } : { reason: 'corrupt' }
}

const stemOf = (entry: NativeEntry) => `${chatName(idOf(entry))}.receipts`
const nameOf = (entry: NativeEntry) => `${stemOf(entry)}.json`

function rowsIn(text: string): NativeReply<Rows> {
  try {
    const value: unknown = JSON.parse(text)
    if (v.is(newer, value)) return { reason: 'unsupported-version' }
    const parsed = v.safeParse(single, value)
    return parsed.success ? { value: parsed.output.rows } : { reason: 'corrupt' }
  } catch {
    return { reason: 'corrupt' }
  }
}

function matching({ conversation }: NativeEntry, rows: Rows): Rows {
  if (!rows.length) return []
  const turns = new Map(conversation.history.map(({ commandId, submittedAt }) => [commandId, submittedAt]))
  return rows.filter((row) => turns.get(row.commandId) === row.submittedAt)
}

export function chatCommandReceipts(data: Pick<AppData, 'read'>, files: ChatFiles) {
  /** Bei reinen Textchats entfällt das Nachlesen bei jedem neuen Stück der Antwort. */
  const withRows = new Set<string>()
  /** Je Chat ein Hinweis, auch wenn seine Datei mehrmals Schaden nimmt. Der nächste Start findet nichts mehr und schweigt. */
  const notices = new Map<string, StoredChatNotice>()
  /** Die Chats, deren beschädigte Belegdatei beiseiteliegt, auch aus einem früheren Start. */
  const laidAside = new Set<string>()

  /** Nur beschädigter Inhalt kommt beiseite, nie eine gerade nicht lesbare Datei oder eine aus einer neueren Fassung. */
  function readRows(entry: NativeEntry): NativeReply<Rows | undefined> {
    const name = nameOf(entry)
    const read = files.read(name)
    if ('reason' in read) return read
    if (read.value === undefined) return { value: undefined }
    const found = rowsIn(read.value)
    if ('value' in found || found.reason !== 'corrupt') return found
    entry.receiptsMissing = true
    const moved = files.setAside(name, asideName(stemOf(entry), read.value))
    if ('reason' in moved) return moved
    laidAside.add(stemOf(entry))
    notices.set(idOf(entry), noticeOn(entry, 'receipts-lost'))
    return { value: undefined }
  }
  /** Sucht, was beiseiteliegt; `false`, wenn sich das gerade nicht sagen lässt. */
  function findLaidAside(): boolean {
    const names = files.names()
    if ('reason' in names) return false
    for (const name of names.value) {
      const stem = /^([a-f0-9]{40}\.receipts)\..+\.defekt$/.exec(name)?.[1]
      if (stem) laidAside.add(stem)
    }
    return true
  }

  function write(name: string, rows: Rows): NativeReply<true> {
    if (rows.length) {
      withRows.add(name)
      const saved = rows.map(({ commandId, submittedAt, digest }) => ({ commandId, submittedAt, digest }))
      return files.write(name, JSON.stringify({ format: 1, rows: saved }))
    }
    const removed = files.remove(name)
    if ('value' in removed) withRows.delete(name)
    return removed
  }

  /** Auch eine ältere App kann inzwischen Runden ergänzt haben. Nur fehlende
   * Belege passender Runden nachtragen, niemals einen vorhandenen ersetzen. */
  function restore(entries: NativeEntry[], mode: 'read' | 'copy'): NativeEntry[] {
    if (!entries.length) return entries
    const old = readLegacy(data)
    const isSure = findLaidAside() && 'value' in old
    return entries.map((entry) => {
      const name = nameOf(entry)
      const found = mode === 'copy' ? readRows(entry) : { value: undefined }
      if (!isSure || 'reason' in found || laidAside.has(stemOf(entry))) entry.receiptsMissing = true
      if ('reason' in found) return entry
      const before = found.value ?? []
      if (before.length) withRows.add(name)
      const here = matching(entry, before)
      const present = new Set(here.map((row) => row.commandId))
      const legacy = 'value' in old ? old.value[idOf(entry)] : undefined
      const missing = matching(entry, legacy ?? []).filter((row) => !present.has(row.commandId))
      // Beim gescheiterten Umzug gilt noch der Altbestand. Seine Abschrift
      // darf erst nach der Bestätigung des ganzen Chatbestands entstehen.
      if (mode === 'copy' && missing.length) write(name, [...before, ...missing])
      const rows = [...here, ...missing]
      return rows.length ? { ...entry, commandReceipts: rows } : entry
    })
  }

  /** Ein Widerspruch verhindert die Sicherung des Chats. Die Bestätigung sperren wir nur für betroffene Runden.
   * Nach einer gescheiterten Abschrift braucht der nächste Beleg auch die älteren Runden noch einmal. */
  function additions(entry: NativeEntry, kept: Rows, requested: Rows, first: boolean): NativeReply<Rows> {
    let rows = requested
    if (first && requested.length) {
      const old = readLegacy(data)
      // Liegt die eigene Datei beiseite, gelten ältere Runden ohnehin als unklar: Der Altbestand hält dann nichts mehr auf.
      if ('reason' in old && !laidAside.has(stemOf(entry))) return old
      const before = 'value' in old ? old.value[idOf(entry)] : undefined
      rows = [...matching(entry, before ?? []), ...requested]
    }
    const known = new Map<string, string>()
    const conflicts = new Map<string, number>()
    function remember({ commandId, submittedAt, digest }: Rows[number]) {
      const previous = known.get(commandId)
      if (previous === undefined) known.set(commandId, digest)
      else if (previous !== digest) conflicts.set(commandId, submittedAt)
      return previous === undefined
    }
    for (const row of kept) remember(row)
    const added = rows.filter(remember)
    if (!conflicts.size) return { value: added }
    // Frühere Widersprüche erst nach der Sicherung aufheben. Die Originalbelege bleiben unverändert.
    entry.disputedReceipts = new Map([...(entry.disputedReceipts ?? []), ...conflicts])
    return { reason: 'wrong-request' }
  }

  function save(chat: NativeEntry, journal: (chat: NativeEntry) => NativeReply<true>): NativeReply<true> {
    // Der Schreiber braucht auch bei der späteren Erneuerung den aktuellen Eintrag,
    // damit er die Rücknahme einer fehlgeschlagenen Änderung sieht.
    const { commandReceipts = [] } = chat
    const name = nameOf(chat)
    if (!commandReceipts.length && !chat.disputedReceipts && !withRows.has(name)) return journal(chat)
    const found = readRows(chat)
    const requested = matching(chat, commandReceipts)
    if ('reason' in found) return requested.length ? found : journal(chat)
    const before = found.value ?? []
    // Auch beim direkten Sichern ohne Laden bleiben die Belege unveränderter Runden gültig.
    const kept = matching(chat, before)
    const extra = additions(chat, kept, requested, !found.value)
    if ('reason' in extra) return extra
    const added = extra.value
    // Bis zur Bestätigung des Journals muss auch der vorige Verlauf alle seine Belege finden.
    if (added.length) {
      const secured = write(name, [...before, ...added])
      if ('reason' in secured) return secured
    }
    const saved = journal(chat)
    if ('reason' in saved) return saved
    delete chat.disputedReceipts
    // Der Verlauf gilt bereits. Bei einem Fehler räumt die nächste Sicherung die verwaisten Belege auf.
    if (kept.length !== before.length) write(name, [...kept, ...added])
    return saved
  }
  /** Vor der Wiederverwendung einer gelöschten Kennung muss auch die ältere
   * gemeinsame Datei frei von ihren Belegen sein. */
  function legacyIds(): NativeReply<Set<string>> {
    const old = readLegacy(data)
    if ('reason' in old) return old
    return { value: new Set(Object.keys(old.value)) }
  }
  /** Ein gelöschter Chat braucht keinen Hinweis mehr. */
  const forget = (id: string): void => void notices.delete(id)
  return { restore, save, legacyIds, forget, notices: () => [...notices.values()] }
}
