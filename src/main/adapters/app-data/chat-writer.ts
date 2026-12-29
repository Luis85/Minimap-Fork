/**
 * Schreibt einen Chat (remote-control/375). Jede Sicherung hängt eine Zeile an sein Ende; liegt sie auf der Platte, heißt
 * er gespeichert. Der ganze Chat ist nur eine Zusammenfassung davon. Er entsteht daneben, in Teilen, und nur, wenn hier
 * kein Lauf arbeitet (`chat-renewal.ts`).
 *
 * Beginnt er, kommt Neues an den anderen Platz. Der alte wird erst frei, wenn der ganze Chat samt Umbenennen sicher
 * liegt. Gelingt das nicht, wächst das aktuelle Ende weiter: Es wird nie gekürzt, und ein drittes gibt es nicht.
 */
import type { ChatFiles } from '../../ports/chat-files'
import type { NativeReply } from '../../ports/native-agent-provider'
import type { NativeEntry } from '../../ports/native-history'
import { changeOf, headOfEnd, knownOf, type Known } from './chat-line'
import { chatName, endName, SLOTS, wholeName, wholeParts, type ReadChat, type Slot } from './chat-text'

/** Ab hier lohnt sich eine neue ganze Datei: so viele Zeichen im Ende, bei großen Chats ein Viertel von ihnen. */
export const LONG_END = 256 * 1024
const SHARE = 4

type Files = Pick<ChatFiles, 'read' | 'write' | 'append' | 'writeLater' | 'remove'>
export type ChatWriter = ReturnType<typeof chatWriter>

export function chatWriter(files: Files, longEnd: number, id: string, start?: ReadChat) {
  const chat = chatName(id)
  let known: Known | undefined = start && knownOf(start.entry)
  let { last = 0, size = 0, ends = {}, slot = 1 as Slot, isCut = false } = start ?? {}
  let latest: NativeEntry | undefined
  let isGone = false

  /**
   * Der ganze Chat in einem Zug: beim ersten Mal, dann ist er klein, und nach einer Lücke. Die Enden mit der Lücke liegen
   * da schon als Abschrift daneben; ihre Nummern sind kleiner als die neue und zählen nicht mehr.
   */
  function writeWhole(entry: NativeEntry): NativeReply<true> {
    const text = [...wholeParts(entry, last + 1)()].join('')
    const saved = files.write(wholeName(chat), text)
    if ('reason' in saved) return saved
    last += 1
    size = text.length
    known = knownOf(entry)
    for (const at of SLOTS) if (ends[at]) files.remove(endName(chat, at))
    ends = {}
    isCut = false
    return saved
  }

  function append(line: string): NativeReply<true> {
    const name = endName(chat, slot)
    const end = ends[slot]
    // Der erste Eintrag ersetzt, was von früher noch auf dem Platz liegt.
    if (!end) {
      const text = headOfEnd(id) + line
      const saved = files.write(name, text)
      if ('value' in saved) ends[slot] = { length: text.length, isTorn: false }
      return saved
    }
    if (!end.isTorn) {
      const saved = files.append(name, line)
      if ('value' in saved) end.length += line.length
      // Vielleicht steht die Zeile halb da. Dahinter darf nichts mehr kommen.
      else end.isTorn = true
      return saved
    }
    // Das heile Stück und die neue Zeile zusammen, in einem Zug an derselben Stelle: kein drittes Ende.
    const text = files.read(name)
    if ('reason' in text) return text
    if (text.value === undefined || text.value.length < end.length) return { reason: 'storage' }
    const saved = files.write(name, text.value.slice(0, end.length) + line)
    if ('value' in saved) ends[slot] = { length: end.length + line.length, isTorn: false }
    return saved
  }

  function save(entry: NativeEntry): NativeReply<true> {
    latest = entry
    if (!known || isCut) return writeWhole(entry)
    const now = knownOf(entry)
    const line = changeOf(entry, now, known, last + 1)
    if (line === undefined) return { value: true }
    const saved = append(line)
    if ('reason' in saved) return saved
    last += 1
    known = now
    return saved
  }

  /** Alle Enden zusammen, in Zeichen. */
  const tail = (): number => SLOTS.reduce((sum, at) => sum + (ends[at]?.length ?? 0), 0)
  return {
    save,
    /** Das Ende ist lang, und hier arbeitet kein Lauf: Zeit für eine neue ganze Datei. */
    isDue: (): boolean =>
      !isGone && latest?.conversation.snapshot.phase !== 'active' && tail() > Math.max(longEnd, size / SHARE),
    /** `false`: Es gelang nicht. Verloren ist nichts, das Ende hat weiter alles. */
    async renew(): Promise<boolean> {
      // Was noch nicht gesichert ist, stünde sonst im ganzen Chat und danach noch einmal im Ende.
      if (!latest || 'reason' in save(latest)) return false
      const through = last
      const parts = wholeParts(latest, through)
      const other: Slot = slot === 1 ? 2 : 1
      const before = slot
      // Liegt dort noch das Ende eines gescheiterten Anlaufs, bleibt alles auf diesem Platz.
      const isSwitched = !ends[other]
      if (isSwitched) slot = other
      let length = 0
      async function* measured(): AsyncGenerator<string> {
        for (const part of parts()) {
          length += part.length
          yield part
          await new Promise((resolve) => setImmediate(resolve))
        }
      }
      const saved = await files.writeLater(wholeName(chat), measured(), () => !isGone)
      if ('reason' in saved || !saved.value) return isGone
      size = length
      // Bleibt die Datei liegen, zählt sie beim Laden nicht: Ihre Nummern stehen schon im ganzen Chat.
      const free = isSwitched ? before : other
      files.remove(endName(chat, free))
      delete ends[free]
      return true
    },
    /** Der Chat ist gelöscht: Was gerade noch geschrieben wird, ersetzt nichts mehr. */
    forget(): void {
      isGone = true
    }
  }
}
