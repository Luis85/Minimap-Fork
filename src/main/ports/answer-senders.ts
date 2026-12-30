/**
 * Von wem eine Antwort kam, die ihr Agent noch nicht hat (remote-control/432): vom Rechner oder von genau einem Gerät. Es
 * zählt bis zur Zustellung, auch nach einem Neustart: Ein Gerät löst nur aus, was es selbst dürfte. Ohne Eintrag ist die
 * Herkunft unbekannt, etwa bei Antworten aus einer Fassung vor 432; dann beginnt nichts von selbst.
 */
import type { SessionId } from '../../shared/brands'

export interface AnswerSenders {
  /**
   * Von wem diese Antwort kam, auch wenn die Frage inzwischen einem anderen Chat gehört; ohne `device` vom Rechner.
   * `unknown`: Dazu steht nichts da. `unreadable`: Der Bestand lässt sich nicht lesen.
   */
  of(session: SessionId, eventId: string): { device: string | undefined } | { reason: 'unknown' | 'unreadable' }
  /**
   * Vor der Antwort selbst gesichert, ohne `device` vom Rechner; was schon dasteht, bleibt. `isNew`: Der Eintrag kam erst
   * jetzt dazu und geht mit `forget` wieder, wenn die Antwort nicht zählt.
   */
  note(session: SessionId, eventId: string, device: string | undefined): { isNew: boolean } | { reason: 'unsaved' }
  /** Der Agent hat die Antwort bestätigt, oder es gibt sie nicht. */
  forget(session: SessionId, eventId: string): void
}
