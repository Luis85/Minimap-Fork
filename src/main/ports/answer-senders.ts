/**
 * Welches Gerät eine Antwort gab, die ihr Agent noch nicht hat (remote-control/432). Es zählt bis zur Zustellung, auch nach
 * einem Neustart: Das Gerät löst nur aus, was es selbst dürfte. Eine Antwort ohne Eintrag kam vom Rechner.
 */
import type { SessionId } from '../../shared/brands'

export interface AnswerSenders {
  /** Das Gerät dieser Antwort, auch wenn die Frage inzwischen einem anderen Chat gehört; `reason`, wenn sich der Bestand nicht lesen lässt: Dann ist es unbekannt, nicht der Rechner. */
  of(session: SessionId, eventId: string): { device?: string | undefined } | { reason: 'unreadable' }
  /** Vor der Antwort selbst gesichert; ein schon genanntes Gerät bleibt. `false`: nicht gesichert. */
  note(session: SessionId, eventId: string, device: string): boolean
  /** Die Antwort steht nicht mehr aus. */
  forget(session: SessionId, eventId: string): void
}
