/**
 * Sessions an Tickets und Features, die ein Agent verknüpfte (remote-control/265): nur auf diesem Rechner, damit keine
 * Kennung ins Repository gerät. Was ein Mensch am Board verknüpft, steht weiter in den Dateien (`sessions:`); eine Zeile
 * hier sagt dazu nur, dass es bloß verknüpft ist (remote-control/536).
 */
import type { AbsolutePath, SessionId } from '../../shared/brands'
import type { Disposable } from './disposable'

export interface BoardSession {
  kind: 'ticket' | 'feature'
  /** Beim Ticket Bereich und Nummer (`chat/01`), beim Feature sein Ordner. */
  id: string
  /** Wie das Ziel hieß; daran findet das Board es nach einem Umzug wieder. */
  title: string
  session: SessionId
  /** Bloß verknüpft; ohne das Feld arbeitet sie daran, wie in jeder älteren Zeile (remote-control/536). */
  linked?: true
  /**
   * Mit `linked`: die Datei des Tickets, in die der Nutzer die Session dabei von Hand schrieb. Nur an diesem Ticket gilt
   * sie auch dann als bloß verknüpft, wenn sie in der Datei steht.
   */
  file?: string
}

export interface BoardSessions {
  /** Ohne lesbare Ablage keine. */
  of(environment: AbsolutePath): readonly BoardSession[]
  /**
   * `false`: Es ließ sich nicht speichern. Schon verknüpft gilt als gespeichert; aus „verknüpft“ wird „arbeitet daran“,
   * nie umgekehrt. Eine neue Angabe zur Datei (`file`) ersetzt die alte.
   */
  link(environment: AbsolutePath, more: readonly BoardSession[]): boolean
  /** Löst alle, für die `gone` gilt; ohne eine solche gilt es als gespeichert. */
  unlink(environment: AbsolutePath, gone: (one: BoardSession) => boolean): boolean
  /** Nach jeder Änderung, mit der Umgebung. */
  onSaved(listener: (environment: AbsolutePath) => void): Disposable
}
