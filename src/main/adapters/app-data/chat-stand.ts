/**
 * Der Stand des Umzugs (remote-control/375). Steht er da, gelten die Dateien je Chat; vorher gilt der alte Bestand. Er
 * merkt sich, wie der alte aussah: Hat danach eine ältere App weitergearbeitet, fällt es beim nächsten Start auf. Und er
 * nennt Gelöschtes, damit es aus dem alten Bestand nie zurückkommt.
 */
import * as v from 'valibot'
import { providerId, threadId } from '../../../shared/sessions/native-values'
import { chatNotice } from '../../../shared/sessions/chat-notices'
import type { ChatFiles } from '../../ports/chat-files'
import type { NativeReply } from '../../ports/native-agent-provider'

export const STAND = 'stand.json'
const ids = v.array(v.string())
const fields = {
  format: v.literal(1),
  /** Der Stempel des alten Bestands. */
  old: v.string(),
  /**
   * Je Chat sein Stand im alten Bestand und die Nummer seiner letzten Zeile hier, vom letzten Abgleich. Entstand er erst
   * hier, ist `there` leer; er steht trotzdem da, damit auffällt, wenn alle seine Dateien fehlen.
   */
  seen: v.record(v.string(), v.object({ there: v.string(), here: v.number() })),
  /** Gelöschte Chats. Sie bleiben gemerkt. */
  gone: ids,
  /** Gelöschte Chats, zu denen irgendwo noch etwas dasein kann. Fehlt einer in `gone`, entstand er neu: Dann nur im alten Bestand. */
  leaving: ids,
  /** Zu denen aus `leaving` das Gespräch beim Anbieter: Die Datei, in der es stand, geht vor ihm. */
  threads: v.optional(v.record(v.string(), v.object({ providerId, threadId }))),
  /** Beschädigte Chats, an denen eine ältere App weiterarbeitete. Der Abgleich folgt, sobald sie wieder zu lesen sind. */
  waits: v.optional(ids),
  /** Was der laufende Abgleich dem Nutzer sagen will. Bricht er ab, sagt es der nächste Start. */
  says: v.fallback(
    v.optional(
      v.array(v.object({ ...chatNotice.entries, id: v.optional(v.string()), environment: v.optional(v.string()) }))
    ),
    undefined
  ),
  /** Der Umzug läuft: Die Dateien daneben sind Abschriften, der alte Bestand gilt noch. */
  moving: v.optional(v.literal(true)),
  /** Der vorige Stand ging verloren: Ob im alten Bestand noch ein Chat fehlt oder gelöscht ist, weiß nur der Nutzer. */
  lost: v.optional(v.literal(true))
}
/** Was eine neuere Fassung ergänzt, bleibt beim Schreiben stehen. */
const stand = v.looseObject(fields)
const newer = v.object({ format: v.pipe(v.number(), v.minValue(2)) })
type Known = v.InferOutput<v.ObjectSchema<typeof fields, undefined>>
export type Stand = Omit<Known, 'format'>

/** `undefined`: Es gibt noch keinen. */
export function readStand(files: Pick<ChatFiles, 'read'>): NativeReply<Stand | undefined> {
  const read = files.read(STAND)
  if ('reason' in read || read.value === undefined) return read as NativeReply<undefined>
  try {
    const value: unknown = JSON.parse(read.value)
    if (v.is(newer, value)) return { reason: 'unsupported-version' }
    const parsed = v.safeParse(stand, value)
    if (!parsed.success) return { reason: 'corrupt' }
    const { format: _format, ...rest }: Known = parsed.output
    return { value: rest }
  } catch {
    return { reason: 'corrupt' }
  }
}

export const writeStand = (files: Pick<ChatFiles, 'write'>, stand: Stand): NativeReply<true> =>
  files.write(STAND, JSON.stringify({ format: 1, ...stand }))

/** Die Gelöschten, zu denen auch hier noch etwas dasein kann. */
export const leavingWhole = ({ gone, leaving }: Pick<Stand, 'gone' | 'leaving'>): string[] =>
  leaving.filter((id) => gone.includes(id))

/** Der Stand, wenn zu diesen gelöschten Chats nichts mehr daliegt; `gone` nennt sie weiter. */
export function withoutLeaving(stand: Stand, ids: ReadonlySet<string>): Stand {
  const others = <T>(all: Readonly<Record<string, T>>) =>
    Object.fromEntries(Object.entries(all).filter(([id]) => !ids.has(id)))
  const threads = others(stand.threads ?? {})
  return {
    ...stand,
    threads: Object.keys(threads).length ? threads : undefined,
    // Ein neu entstandener behält seinen Vermerk.
    seen: Object.fromEntries(Object.entries(stand.seen).filter(([id]) => !ids.has(id) || !stand.gone.includes(id))),
    leaving: stand.leaving.filter((id) => !ids.has(id))
  }
}
