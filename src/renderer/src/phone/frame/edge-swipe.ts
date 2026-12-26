/**
 * Der Wisch zurück und vor (remote-control/201, 225), rein: wohin er geht, wann er einer ist und wann er gilt. Am Rand
 * steht seine Seite schon fest; mitten im Inhalt sagt sie erst die Richtung, und er braucht mehr Weg.
 */

/** Woher er kommt: von links geht es zurück, von rechts wieder vor. */
export type Edge = 'left' | 'right'

/** So breit ist der Streifen am Rand; der Inhalt beginnt meist erst bei 16 px. */
const EDGE = 24
/** Vorher ist nicht zu sagen, wohin der Finger will. */
const SLACK = 4
/** Mitten im Inhalt muss er so viel mehr quer als senkrecht gehen: Schräg rollt der Daumen. */
const FLAT = 1.5
/** Ab `far` gilt der Wisch beim Loslassen, ein schneller schon ab `flick`. */
const RIM = { far: 72, flick: 28 }
const INSIDE = { far: 104, flick: 48 }
/** So schnell ist ein schneller, in px je ms. */
const FAST = 0.5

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

/** Wohin ein Wisch mitten im Inhalt geht. `undefined`: noch offen. `false`: Er rollt senkrecht oder schräg. */
export function sideOf(dx: number, dy: number): Edge | false | undefined {
  if (Math.max(Math.abs(dx), Math.abs(dy)) < SLACK) return undefined
  if (Math.abs(dx) <= Math.abs(dy) * FLAT) return false
  return dx > 0 ? 'left' : 'right'
}

/** 0 bis 1; mit 1 gilt er. `inside`: Er begann nicht am Rand. */
export const progress = (distance: number, inside: boolean): number =>
  Math.min(1, distance / (inside ? INSIDE : RIM).far)

/** Gilt er beim Loslassen? `speed`: die letzte Geschwindigkeit ins Bild, in px je ms. */
export function counts(distance: number, speed: number, inside: boolean): boolean {
  const { far, flick } = inside ? INSIDE : RIM
  return distance >= far || (distance >= flick && speed >= FAST)
}
