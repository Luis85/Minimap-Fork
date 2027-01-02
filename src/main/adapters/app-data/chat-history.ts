/**
 * Die Chats, je einer in eigenen Dateien (remote-control/375). Eine Änderung schreibt nur ihren Chat; beim Laden zieht der
 * alte gemeinsame Bestand einmal um. Was gelöscht ist, steht zuerst im Stand, dann verschwinden die Dateien, auch aus dem
 * alten Bestand: So kehrt es nach einem Abbruch nicht zurück.
 */
import type { SessionId } from '../../../shared/brands'
import type { AppData } from '../../ports/app-data'
import type { ChatFiles } from '../../ports/chat-files'
import type { Logger } from '../../ports/logger'
import type { NativeReply } from '../../ports/native-agent-provider'
import type { NativeEntry, NativeHistory, RestOfChats, StoredChatNotice } from '../../ports/native-history'
import { chatCommandReceipts } from './chat-command-receipts'
import { moveChats, takeOver, type Chats } from './chat-move'
import { layAside, readChats } from './chat-reading'
import { chatRenewal } from './chat-renewal'
import { withoutLeaving, readStand, STAND, writeStand, type Stand } from './chat-stand'
import { chatIn, chatName, idOf } from './chat-text'
import { chatWriter, LONG_END, type ChatWriter } from './chat-writer'
import { growingPause } from './growing-pause'
import { readOldChats } from './old-history'

const startedAt = ({ conversation, lastActivity }: NativeEntry): number =>
  conversation.history[0]?.submittedAt ?? lastActivity ?? 0

export function chatHistory(
  data: Pick<AppData, 'read'>,
  files: ChatFiles,
  log?: Pick<Logger, 'error'>,
  { now = Date.now, longEnd = LONG_END }: { now?: () => number; longEnd?: number } = {}
): NativeHistory {
  /** Ohne ihn gilt noch der alte Bestand. */
  let stand: Stand | undefined
  let writers = new Map<string, ChatWriter>()
  let damaged: ReadonlyMap<string, StoredChatNotice> = new Map()
  let noted: readonly StoredChatNotice[] = []
  let isAdopting = false
  /** Warum sich nichts lesen ließ: Dann schreibt auch niemand etwas darüber. */
  let refused: Extract<NativeReply<never>, { reason: unknown }> | undefined
  /** Im alten Bestand steht noch, was hier gelöscht ist: Er ließ sich nicht ändern. */
  let isCopyLeft = false
  /** Es räumt gerade auf; `again`: Inzwischen kam etwas dazu. */
  let sweeping: { again: boolean } | undefined
  /** Ohne ihn bleibt jeder gelöschte Chat vermerkt. */
  let clearRest: RestOfChats | undefined
  const receipts = chatCommandReceipts(data, files, log)
  const renewal = chatRenewal(now, log)
  /** Ein Umzug liest und schreibt alle Chats. Scheitert er, darf nicht jede Sicherung wieder so lange dauern. */
  const moving = growingPause(now)
  /** Ein Schreiben des Standes galt als gescheitert und kann trotzdem dastehen: Erst muss er wieder feststehen. */
  let isOpen = false
  /** Von einem kaputten Stand gibt es noch keine Abschrift: Vorher schreibt niemand einen neuen. */
  let isBroken = false
  /** Ausdrücklich gelöscht. */
  const deleted = new Set<string>()

  function note(): void {
    for (const id of stand?.gone ?? []) deleted.add(id)
  }

  /** Schreibt den Stand; erst dann gilt er. Scheitert es, soll der vorige dastehen. */
  function settle(next: Stand): NativeReply<true> {
    const kept = keepBroken()
    if ('reason' in kept) return kept
    const written = writeStand(files, next)
    if ('value' in written) {
      stand = next
      isOpen = false
    } else {
      isOpen = true
      firm()
    }
    note()
    return written
  }
  /**
   * Stellt sicher, dass der geltende Stand dasteht. Sonst löschte ein nur scheinbar gescheitertes Löschen den Chat beim
   * nächsten Start doch, samt allem, was danach noch als gesichert galt.
   */
  function firm(): NativeReply<true> {
    if (!isOpen || !stand) return { value: true }
    const written = writeStand(files, stand)
    if ('value' in written) isOpen = false
    return written
  }

  /** Eine kaputte Fassung nennt vielleicht noch, was gelöscht war: Ohne Abschrift davon überschreibt sie niemand. */
  function keepBroken(): NativeReply<true> {
    if (!isBroken) return { value: true }
    const broken = files.read(STAND)
    if ('reason' in broken) return broken
    const kept = broken.value === undefined ? { value: true as const } : layAside(files, 'stand', broken.value)
    if ('value' in kept) isBroken = false
    return kept
  }

  /** Erst zusammen mit den gelesenen Journalenden darf der Stand das nächste Sichern freigeben. */
  function withStand(known: Stand, chats: Chats): NativeReply<Chats> {
    writers = new Map([...chats].map(([id, read]) => [id, chatWriter(files, longEnd, id, read)]))
    stand = known
    return { value: chats }
  }

  /** Der alte Bestand ist noch nicht umgezogen, oder sein Umzug brach ab. */
  function moved(): NativeReply<Chats> {
    const stamp = files.old.stamp()
    if ('reason' in stamp) return stamp
    const old = stamp.value ? readOldChats(data, log) : { value: [] }
    if ('reason' in old) return old
    const first = moveChats(files, stamp.value, old.value)
    if ('value' in first) {
      moving.succeeded()
      noted = []
      return withStand(first.value.stand, first.value.chats)
    }
    log?.error('native-chats.move', first.reason)
    moving.failed()
    noted = [{ reason: 'not-moved' }]
    // Der alte Bestand gilt weiter. Gesichert wird erst wieder, wenn der Umzug gelingt.
    const asRead = ({ entry }: { entry: NativeEntry }) =>
      ({ entry, last: 0, size: 0, ends: {}, slot: 1, isCut: false }) as const
    return { value: new Map(old.value.map((one) => [idOf(one.entry), asRead(one)])) }
  }

  /** Die Dateien je Chat gelten. */
  function present(known: Stand): NativeReply<Chats> {
    const read = readChats(files, known.gone, log)
    if ('reason' in read) return read
    const { chats, cut } = read.value
    const unread = new Set(read.value.damaged.keys())
    damaged = withMissing(read.value.damaged, chats, known)
    noted = cut
    const found = files.old.stamp()
    if ('reason' in found) return untaken(known, found.reason)
    const stamp = found.value
    const isReadable = (id: string): boolean => !unread.has(chatName(id))
    // Fehlt die Datei eines Chats ganz, steht er vielleicht noch im alten Bestand.
    const isUnsettled = !!known.says?.length || known.waits?.some(isReadable)
    const isDue = stamp !== known.old || isUnsettled || damaged.size > unread.size
    if (known.lost || !stamp || !isDue) return withStand(known, chats)
    const old = readOldChats(data, log)
    const taken = 'reason' in old ? old : takeOver(files, { chats, stand: known, damaged: unread }, stamp, old.value)
    if ('reason' in taken) return untaken(known, taken.reason)
    damaged = withMissing(read.value.damaged, chats, taken.value.stand)
    noted = [...cut, ...taken.value.notices]
    return withStand(taken.value.stand, chats)
  }

  /** Dazu Chats, die der Stand nennt und von denen keine Datei mehr da ist. */
  function withMissing(found: ReadonlyMap<string, StoredChatNotice>, chats: Chats, { seen, gone }: Stand) {
    const all = new Map(found)
    for (const id of Object.keys(seen)) {
      const name = chatName(id)
      if (chats.has(id) || all.has(name) || gone.includes(id)) continue
      all.set(name, { id, reason: 'corrupt' })
      log?.error('native-chats.missing', name)
    }
    return all
  }

  /**
   * Der Abgleich mit dem alten Bestand gelang nicht ganz; der nächste Start versucht es wieder. Einzelne Chats können
   * schon ersetzt sein, auch wenn ihr Schreiben als gescheitert galt. Darum zählt nur, was jetzt auf der Platte steht:
   * Sonst bekäme die nächste Nachricht eine Nummer, die dort schon vergeben ist, und fehlte nach dem Neustart.
   */
  function untaken(known: Stand, reason: string): NativeReply<Chats> {
    log?.error('native-chats.take-over', reason)
    const again = readChats(files, known.gone, log)
    if ('reason' in again) return again
    damaged = withMissing(again.value.damaged, again.value.chats, known)
    noted = [...again.value.cut, { reason: 'not-imported' }]
    return withStand(known, again.value.chats)
  }

  /** Der Stand fehlt oder ist nicht zu lesen, die Chats sind da: Sie gelten, und nichts wird von selbst übernommen. */
  function withoutStand(): NativeReply<Chats> {
    const stamp = files.old.stamp()
    if ('reason' in stamp) return stamp
    const next: Stand = { old: stamp.value, seen: {}, gone: [], leaving: [], ...(stamp.value ? { lost: true } : {}) }
    const read = present(next)
    if ('reason' in read) return read
    isBroken = true
    settle(next)
    return read
  }

  function placed(mode: 'read' | 'write'): NativeReply<Chats> {
    const found = readStand(files)
    if ('reason' in found && found.reason !== 'corrupt') return found
    if ('reason' in found) log?.error('native-chats.stand', found.reason)
    else if (found.value?.moving) return moved()
    else if (found.value) return present(found.value)
    const names = files.names()
    if ('reason' in names) return names
    if (names.value.some(chatIn)) return withoutStand()
    // Auch beim direkten Sichern ohne Laden gilt ein vorhandener Stand. Nur ein neuer braucht jetzt den Umzug.
    if (mode === 'write') return moved()
    const stamp = files.old.stamp()
    if ('reason' in stamp) return stamp
    return stamp.value ? moved() : { value: new Map() }
  }

  /** Nimmt Gelöschtes aus dem alten Bestand; `value`: dessen neuer Stempel, wenn er danach gilt. */
  async function droppedThere({ old, leaving }: Stand): Promise<NativeReply<string | undefined>> {
    const stamp = files.old.stamp()
    if ('reason' in stamp) return stamp
    if (!stamp.value) {
      isCopyLeft = false
      return { value: undefined }
    }
    const dropped = await files.old.drop(leaving)
    isCopyLeft = 'reason' in dropped
    if ('reason' in dropped) {
      log?.error('native-chats.drop-old', dropped.reason)
      return dropped
    }
    // Schrieb eine ältere App dort inzwischen, bleibt der alte Stempel: Der nächste Start gleicht ab.
    return { value: stamp.value === old ? dropped.value : undefined }
  }
  /** Alles außerhalb der Chats. Erst im nächsten Zug: Wer hier aufräumt, darf nach den Chats fragen. */
  async function restGone({ threads, leaving }: Stand, part: 'first' | 'last'): Promise<boolean> {
    await Promise.resolve()
    if (!clearRest) return false
    const failed = await clearRest(new Map(leaving.map((id) => [id as SessionId, threads?.[id]])), part)
    if (failed.length) log?.error('native-chats.rest', failed.join(', '))
    return failed.length === 0
  }
  /** Nimmt Gelöschtes aus allen Dateien; was nicht gelingt, folgt beim nächsten Löschen oder Start. */
  async function sweep(): Promise<void> {
    while (stand?.leaving.length) {
      const before = stand
      const isFirstGone = await restGone(before, 'first')
      if ('reason' in cleared(new Set(before.leaving.map(chatName)))) return
      const dropped = await droppedThere(before)
      if ('reason' in dropped) return
      const isLastGone = await restGone(before, 'last')
      const isRestGone = isFirstGone && isLastGone
      const done = new Set(before.leaving)
      const next = { ...stand, old: dropped.value ?? stand.old }
      // Bleibt vom Rest etwas, bleiben sie vermerkt; der Stempel des alten Bestands gilt trotzdem.
      if ('reason' in settle(isRestGone ? withoutLeaving(next, done) : next) || !isRestGone) return
    }
  }
  /** Räumt auf, was von einem gelöschten Chat noch daliegt. */
  function cleared(chats: ReadonlySet<string>): NativeReply<true> {
    const names = files.names()
    if ('reason' in names) return names
    const failed = names.value.filter((name) => chats.has(name.split('.')[0]!)).map((name) => files.remove(name))
    return failed.find((one) => 'reason' in one) ?? { value: true }
  }
  /**
   * Der Chat ist gesichert; nun steht er auch im Stand. Entstand ein gelöschter neu, gilt erst damit die Löschung nicht
   * mehr: Bricht es vorher ab, bleibt er gelöscht.
   */
  function recorded(id: string, known: Stand): NativeReply<true> {
    const isBack = known.gone.includes(id)
    if (known.seen[id] && !isBack) return { value: true }
    const settled = settle({
      ...known,
      seen: { ...known.seen, [id]: known.seen[id] ?? { there: '', here: 0 } },
      gone: known.gone.filter((one) => one !== id)
    })
    if ('value' in settled) deleted.delete(id)
    // Sonst ist der Chat trotzdem gesichert, und die nächste Sicherung holt den Vermerk nach.
    return isBack ? settled : { value: true }
  }
  /** Löschte eine Fassung, die nur die Chats selbst aufräumte, holt Minimap den Rest nach, auch nach jedem Rückweg. */
  function noteRest(): void {
    if (!stand) return
    // Eine frühere App konnte die Löschung als vollständig vermerken,
    // obwohl sie die gemeinsame Belegdatei noch nicht kannte.
    const known = new Set(stand.restGone)
    if (known.size) {
      const remaining = receipts.legacyIds()
      if ('value' in remaining) for (const id of remaining.value) known.delete(id)
    }
    for (const id of stand.leaving) known.add(id)
    const missed = stand.gone.filter((id) => !known.has(id))
    if (missed.length) settle({ ...stand, leaving: [...stand.leaving, ...missed] })
  }
  function clear(): void {
    if (sweeping) {
      sweeping.again = true
      return
    }
    const mine = (sweeping = { again: false })
    const done = (): void => {
      sweeping = undefined
      if (mine.again) clear()
    }
    // Scheitert es, bleibt es im Stand vermerkt, und der nächste Start räumt auf.
    void sweep().then(done, (error: unknown) => {
      log?.error('native-chats.sweep', error)
      sweeping = undefined
    })
  }

  function open(chats: Chats): NativeEntry[] {
    const entries = Array.from(chats.values(), ({ entry }) => entry)
    if (!stand) return receipts.restore(entries, 'read')
    note()
    noteRest()
    clear()
    return receipts.restore(entries, 'copy')
  }
  /** Der erste Schreibvorgang nach einem gescheiterten oder noch nicht nötigen Umzug. */
  function ready(): NativeReply<Stand> {
    if (refused) return refused
    if (stand) {
      const settled = firm()
      return 'reason' in settled ? settled : { value: stand }
    }
    // Lesen lassen sich die Chats inzwischen weiter, nur sichern noch nicht.
    if (!moving.isOver()) return { reason: 'storage' }
    const again = placed('write')
    if ('reason' in again) return again
    if (!stand) return { reason: 'storage' }
    open(again.value)
    return { value: stand }
  }

  return {
    load() {
      const read = placed('read')
      refused = 'reason' in read ? read : undefined
      if ('reason' in read) return read
      const entries = open(read.value)
      return { value: entries.toSorted((one, other) => startedAt(one) - startedAt(other)) }
    },
    save(entry) {
      const id = idOf(entry)
      const current = ready()
      if ('reason' in current) return current
      // Zu dieser Kennung liegt eine Datei, die niemand lesen konnte. Sie wird nie überschrieben.
      if (damaged.has(chatName(id))) return { reason: 'storage' }
      // Erst muss weg sein, was von ihm noch daliegt: Sonst gälte es für den neuen.
      if (current.value.leaving.includes(id)) return { reason: 'storage' }
      if (current.value.gone.includes(id)) {
        // Auch wenn sich der nachgeholte Löschvermerk nicht sichern ließ, bleibt die Kennung gesperrt.
        if (!current.value.restGone?.includes(id)) return { reason: 'storage' }
        const remaining = receipts.legacyIds()
        if ('reason' in remaining || remaining.value.has(id)) return { reason: 'storage' }
        // Brach ein früheres Neuentstehen ab, liegen seine Dateien noch da.
        const removed = cleared(new Set([chatName(id)]))
        if ('reason' in removed) return removed
        // Der Schreiber von damals hielte sie noch für vorhanden und hängte nur an.
        writers.delete(id)
      }
      const writer = writers.get(id) ?? chatWriter(files, longEnd, id)
      writers.set(id, writer)
      const saved = receipts.save(entry, writer.save)
      if ('reason' in saved) return saved
      const known = recorded(id, stand ?? current.value)
      if ('value' in known) renewal(writer)
      return known
    },
    remove(ids, threads) {
      const current = ready()
      if ('reason' in current) return current
      const { gone, leaving } = current.value
      // Jeder bleibt gemerkt: Sonst kehrte er aus einem alten Bestand zurück, oder was an ihm hing, bliebe für immer liegen.
      const left = settle({
        ...current.value,
        gone: [...new Set([...gone, ...ids])],
        leaving: [...new Set([...leaving, ...ids])],
        ...(threads && { threads: { ...current.value.threads, ...threads } })
      })
      if ('reason' in left) return left
      for (const id of ids) {
        writers.get(id)?.forget()
        receipts.forget(id)
        writers.delete(id)
      }
      clear()
      return left
    },
    clearRest(rest) {
      clearRest = rest
      clear()
    },
    fateOf(id) {
      if (deleted.has(id)) return 'deleted'
      return damaged.has(chatName(id)) ? 'unreadable' : undefined
    },
    notices: () => [
      ...damaged.values(),
      ...noted,
      ...receipts.notices(),
      ...(stand?.lost ? [{ reason: 'unsure' } as const] : []),
      ...(isAdopting ? [{ reason: 'next-start' } as const] : []),
      ...(isCopyLeft ? [{ reason: 'copy-left' } as const] : [])
    ],
    adopt() {
      if (!stand?.lost) return { value: true }
      const { lost: _lost, ...known } = stand
      // Ein anderer Stempel als jeder echte: Der nächste Start gleicht jeden Chat mit dem alten Bestand ab.
      const settled = settle({ ...known, old: '?' })
      isAdopting = 'value' in settled
      return settled
    }
  }
}
