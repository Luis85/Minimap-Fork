/**
 * Tasten der Bausteine im App-Rahmen (agent-driven-interactions/11, bedienung.md „Ziffern für sichtbare
 * Optionen“): Eine Ziffer 1–9 wählt die Option an dieser Stelle. Nie mit Modifikator (Strg/Cmd+Enter und die
 * Kürzel der App bleiben frei), nie während einer Eingabekomposition. Wählen heißt nur: lokale Auswahl.
 */
interface DigitKey {
  key: string
  isComposing: boolean
  ctrlKey: boolean
  metaKey: boolean
  altKey: boolean
}

/** Die Option zur gedrückten Ziffer; `undefined` für jede andere Taste oder eine Stelle ohne Option. */
export function optionOfDigit<T>(event: DigitKey, options: readonly T[]): T | undefined {
  if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return undefined
  if (!/^[1-9]$/.test(event.key)) return undefined
  return options[Number(event.key) - 1]
}
