/**
 * Was Minimap zu einer Session außerhalb ihres Chats hält und mit ihm verschwindet (remote-control/382). Aufgeräumt wird
 * nur, was jemand ausdrücklich löschte, nie, was gerade fehlt.
 */
import type { NativeSnapshot } from '../../shared/sessions/native-session'

/** Das Gespräch beim Anbieter; danach räumt er auf, was er selbst dazu hält. */
export type GoneThread = Pick<NativeSnapshot, 'providerId' | 'threadId'>

export interface SessionRemains {
  /** Für das Protokoll, wenn es scheitert. */
  name: string
  /**
   * Nimmt alles zu diesen Sessions weg. Es darf doppelt laufen, auch nach einem Abbruch mittendrin. `false`: Es steht
   * vielleicht noch etwas da; der nächste Start versucht es wieder.
   */
  clear(sessions: ReadonlySet<string>): boolean | Promise<boolean>
}
