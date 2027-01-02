/**
 * Wie hoch die Tastatur dieses Geräts war, je Breite der Seite (remote-control/219): So passt der Platz auch beim ersten
 * Tippen nach dem Neuladen, statt nach der Schätzung noch einmal nachzurücken.
 */
import * as v from 'valibot'

const KEY = 'minimap-keyboard'
const heights = v.record(v.string(), v.pipe(v.number(), v.finite(), v.minValue(1)))

export function storedKeyboards(): Map<number, number> {
  try {
    const read = v.safeParse(heights, JSON.parse(localStorage.getItem(KEY) ?? ''))
    return new Map(read.success ? Object.entries(read.output).map(([width, height]) => [Number(width), height]) : [])
  } catch {
    return new Map()
  }
}

export function storeKeyboards(known: ReadonlyMap<number, number>): void {
  try {
    // Dass gerade keine aufging, gilt nur bis zum Neuladen: Eine angeschlossene Tastatur ist vielleicht wieder ab.
    localStorage.setItem(KEY, JSON.stringify(Object.fromEntries([...known].filter(([, height]) => height > 0))))
  } catch {
    // Behält der Browser nichts, wird beim nächsten Mal wieder geschätzt.
  }
}
