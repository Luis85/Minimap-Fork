/**
 * Warum eine gespeicherte Antwort noch nicht beim Agenten ist (remote-control/432). Sie bleibt gesichert und geht von
 * selbst weiter, sobald der Grund wegfällt. Bei `failed` und `unsuited` versucht Minimap es erst wieder, wenn sich der Chat
 * bewegt hat; bei `unclear` nie von selbst.
 *
 * `busy`: Der Chat arbeitet gerade, sie reiht sich ein. `occupied`: Eine andere Session schreibt im Ordner. `right`: Das
 * Gerät, das antwortete, dürfte den Agenten jetzt nicht mehr arbeiten lassen. `handed`: Der Autopilot hat den Pull Request
 * des Chats. `paused`: Eine Antwort vom Handy, und Remote Control ist aus. `off`: Agenten dürfen in diesem Projekt keine
 * Fragen lesen. `unsuited`: Anbieter oder Modell nehmen den Auftrag nicht. `failed`: Der Chat ließ sich nicht fortsetzen.
 * `unclear`: Ob der Auftrag ankam, ist offen; ein zweiter wäre vielleicht doppelt.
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
  'unclear'
] as const
export type AnswerHold = (typeof ANSWER_HOLDS)[number]
