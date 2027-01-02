/** Vergrößern und Verschieben eines Bilds mit den Fingern (remote-control/227); gerechnet von der Mitte der Fläche aus. */
export interface Point {
  x: number
  y: number
}
/** `x` und `y` verschieben die Mitte des Bilds. */
interface Zoom extends Point {
  scale: number
}
export const whole: Zoom = { scale: 1, x: 0, y: 0 }
const MOST = 6
/** Ein Doppeltipp vergrößert so weit. */
const CLOSER = 2.5

const within = (value: number, most: number): number => Math.min(most, Math.max(-most, value))

/** Hält das Bild so, dass es die Fläche nicht verlässt. */
export function held({ scale, x, y }: Zoom, area: { width: number; height: number }): Zoom {
  const kept = Math.min(MOST, Math.max(1, scale))
  const spare = (kept - 1) / 2
  return { scale: kept, x: within(x, area.width * spare), y: within(y, area.height * spare) }
}

/** Dasselbe Bild, `by`-mal so groß; was unter `at` liegt, bleibt dort. */
export function around(zoom: Zoom, by: number, at: Point): Zoom {
  const scale = Math.min(MOST, Math.max(1, zoom.scale * by))
  const real = scale / zoom.scale
  return { scale, x: at.x - (at.x - zoom.x) * real, y: at.y - (at.y - zoom.y) * real }
}

/** Ein Doppeltipp: näher an diese Stelle oder zurück zum ganzen Bild. */
export const toggled = (zoom: Zoom, at: Point): Zoom => (zoom.scale > 1 ? whole : around(whole, CLOSER, at))

const middle = ([one, other]: readonly [Point, Point]): Point => ({
  x: (one.x + other.x) / 2,
  y: (one.y + other.y) / 2
})
const apart = ([one, other]: readonly [Point, Point]): number => Math.hypot(one.x - other.x, one.y - other.y)

/** Zwei Finger gehen von `before` nach `now`: vergrößern um ihre Mitte und mit ihr verschieben. */
export function pinched(zoom: Zoom, before: readonly [Point, Point], now: readonly [Point, Point]): Zoom {
  const from = middle(before)
  const to = middle(now)
  const grown = around(zoom, apart(now) / Math.max(1, apart(before)), from)
  return { ...grown, x: grown.x + to.x - from.x, y: grown.y + to.y - from.y }
}
