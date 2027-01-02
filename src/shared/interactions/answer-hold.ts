/**
 * Warum eine gespeicherte Antwort noch nicht beim Agenten ist (remote-control/432). Sie bleibt gesichert und geht von
 * selbst weiter, sobald der Grund wegfällt. Bei `failed` und `unsuited` versucht Minimap es erst wieder, wenn sich der Chat
 * bewegt hat; bei `unclear` und `unconfirmed` nie von selbst.
 *
 * `busy`: Der Chat arbeitet gerade, sie reiht sich ein. `occupied`: Eine andere Session schreibt im Ordner. `right`: Das
 * Gerät, das antwortete, dürfte den Agenten jetzt nicht mehr arbeiten lassen. `handed`: Der Autopilot hat den Pull Request
 * des Chats. `paused`: Eine Antwort vom Handy, und Remote Control ist aus. `off`: Agenten dürfen in diesem Projekt keine
 * Fragen lesen. `unsuited`: Anbieter oder Modell nehmen den Auftrag nicht. `failed`: Der Chat ließ sich nicht fortsetzen.
 * `unclear`: Ob der Agent sie hat, ist offen; ein zweiter Auftrag wäre vielleicht doppelt. Das gilt auch für Antworten ohne
 * bekannte Herkunft. `unread`: Es ließ sich nicht lesen, von wem sie kam. `unconfirmed`: Der Agent holte sie ab, sein Lauf
 * endete aber, bevor er fertig war. `archived`: Der Chat liegt im Archiv.
 */
export const ANSWER_HOLDS = [
  'busy',
  'occupied',
  'right',
  'handed',
  'paused',
  'off',
  'unsuited',
  'failed',
  'unclear',
  'unread',
  'unconfirmed',
  'archived'
] as const
export type AnswerHold = (typeof ANSWER_HOLDS)[number]
