/**
 * Port „Dateien der Chats“ (remote-control/375): je Chat eine Datei und ihr neues Ende, in einem eigenen Ordner der
 * App-Daten. Er kennt nur Namen und Text; was darin steht, weiß `adapters/app-data/chat-text.ts`.
 */
import type { NativeReply } from './native-agent-provider'

export interface ChatFiles {
  /** Die Namen der Dateien; ohne den Ordner keine. */
  names(): NativeReply<string[]>
  /** `undefined`, wenn es die Datei nicht gibt. */
  read(name: string): NativeReply<string | undefined>
  /** Ersetzt die Datei in einem Zug. `value` heißt: Der Text liegt auf der Platte. */
  write(name: string, text: string): NativeReply<true>
  /** Hängt an die Datei an. Scheitert es, steht der Text vielleicht zum Teil da. */
  append(name: string, text: string): NativeReply<true>
  /**
   * Dasselbe wie `write` für große Dateien, ohne den Hauptthread auf die Platte warten zu lassen. Kurz vor dem Ersetzen fragt es
   * `wanted`: Bei `false` bleibt alles, wie es ist, und die Antwort ist auch `false`.
   */
  writeLater(name: string, parts: AsyncIterable<string>, wanted: () => boolean): Promise<NativeReply<boolean>>
  remove(name: string): NativeReply<true>
  /** Hebt eine beschädigte Datei Byte für Byte unter einem anderen Namen auf. Ein Grund heißt: Sie liegt noch an ihrem Platz. */
  setAside(name: string, aside: string): NativeReply<true>
  /** Der Bestand vor dem Umzug, in dem alle Chats zusammen standen. */
  old: {
    /** Ändert sich mit jedem Schreiben; ohne den alten Bestand leer. Nicht zu lesen heißt nicht, dass es ihn nicht gibt. */
    stamp(): NativeReply<string>
    /** Nimmt diese Chats auch dort heraus und nennt den neuen Stempel. */
    drop(ids: readonly string[]): Promise<NativeReply<string>>
  }
}
