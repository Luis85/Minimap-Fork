/**
 * Der Wisch vom Bildschirmrand (remote-control/201), rein: wo er beginnt, wann er einer ist und wann er gilt. Er beginnt
 * am Rand, nie im Inhalt: So bleiben Rollen, Mindmap und Markieren, was sie sind.
 */

/** Links geht es zurück, rechts wieder vor. */
export type Edge = 'left' | 'right'

/** So breit ist der Streifen am Rand; der Inhalt beginnt meist erst bei 16 px. */
const EDGE = 24
/** Vorher ist nicht zu sagen, wohin der Finger will. */
const SLACK = 4
/** Ab hier gilt der Wisch beim Loslassen. */
const FAR = 72
/** Ein schneller Wisch gilt schon früher. */
const FLICK = { distance: 28, speed: 0.5 }

export function edgeAt(x: number, width: number): Edge | undefined {
  if (x <= EDGE) return 'left'
  return x >= width - EDGE ? 'right' : undefined
}

/** Wie weit der Finger vom Rand ins Bild kam; zurück zum Rand wird es wieder weniger. */
export const inward = (edge: Edge, dx: number): number => Math.max(0, edge === 'left' ? dx : -dx)

/** `undefined`: noch offen. `false`: Er rollt senkrecht oder geht zum Rand hinaus. */
export function isSwipe(edge: Edge, dx: number, dy: number): boolean | undefined {
  if (Math.max(Math.abs(dx), Math.abs(dy)) < SLACK) return undefined
  return inward(edge, dx) > Math.abs(dy)
}

/** 0 bis 1; mit 1 gilt er. */
export const progress = (distance: number): number => Math.min(1, distance / FAR)

/** Gilt er beim Loslassen? `speed`: die letzte Geschwindigkeit ins Bild, in px je ms. */
export const counts = (distance: number, speed: number): boolean =>
  distance >= FAR || (distance >= FLICK.distance && speed >= FLICK.speed)
