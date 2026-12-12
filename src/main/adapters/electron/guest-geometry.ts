/**
 * Die Lage eines Gastes (design-studio/10, Spike 03): Die Oberfläche meldet ihr
 * Rechteck in CSS-Pixeln ohne Zoom, der Hauptprozess rechnet mit dem Zoom der
 * App-Seite und rundet die Kanten nach außen (`cover`). Mit `round` blieb bei
 * Skalierung 2 und Zoom 0,8 oder 1,25 ein Streifen der Gastfläche sichtbar; nach
 * außen steht die View höchstens 1 DIP über. Ohne Electron, damit es sich ohne
 * Fenster prüfen lässt.
 */
import type { CssRect, Geometry } from '../../ports/browser-host'

/** Ganze DIP, wie `View.setBounds` sie nimmt. */
interface Bounds {
  x: number
  y: number
  width: number
  height: number
}

/** Rechenrauschen wie 0,8 × 125 = 100,00000000000001 zählt nicht als eigene Kante. */
const settle = (value: number): number => Math.round(value * 1e6) / 1e6

/** Das Rechteck × Zoom, links und oben abgerundet, rechts und unten aufgerundet. */
export function coverBounds(rect: CssRect, zoom: number): Bounds {
  const left = Math.floor(settle(rect.x * zoom))
  const top = Math.floor(settle(rect.y * zoom))
  const right = Math.ceil(settle((rect.x + rect.width) * zoom))
  const bottom = Math.ceil(settle((rect.y + rect.height) * zoom))
  return { x: left, y: top, width: right - left, height: bottom - top }
}

/** Die letzte Meldung gewinnt: eine gleiche oder ältere Generation wird verworfen. */
export function isNewerGeometry(last: Geometry | undefined, next: Geometry): boolean {
  return !last || next.generation > last.generation
}
