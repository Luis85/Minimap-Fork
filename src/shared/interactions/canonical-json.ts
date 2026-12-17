/**
 * JSON mit sortierten Schlüsseln: Zwei Werte, die sich nur in der Reihenfolge
 * der Schlüssel unterscheiden, ergeben denselben Text. Grundlage für den
 * Vergleich fachlicher Nutzdaten (requestKey, wiederholte Ereignis-ID) und für
 * die Größengrenzen.
 */
import { compareText } from '../util/compare'

export function canonicalJson(value: unknown): string {
  // `undefined` ergibt bei JSON.stringify kein Text; hier den leeren.
  const text: string | undefined = JSON.stringify(value, (_key, item: unknown) => {
    if (typeof item !== 'object' || item === null || Array.isArray(item)) return item
    const entries = Object.entries(item).sort(([a], [b]) => compareText(a, b))
    return Object.fromEntries(entries)
  })
  return text ?? ''
}

/** Sind beide Werte als JSON gleich, unabhängig von der Reihenfolge der Schlüssel? */
export const sameJson = (a: unknown, b: unknown): boolean => canonicalJson(a) === canonicalJson(b)

/** Die Länge des JSON-Texts; `undefined` ergibt 0. */
export const jsonLength = (value: unknown): number => canonicalJson(value).length
