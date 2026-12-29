/** Der sechsstellige Zugangscode, wie ihn jemand eintippt oder einfügt (remote-control/435). */
export const CODE_DIGITS = 6

/** Der Code in einem eingefügten Text, auch mit Leerzeichen, Strich oder Umbruch zwischen den Ziffern. */
export function codeIn(text: string): string | undefined {
  const runs = text.match(/\d(?:[\s\-–]*\d)*/g) ?? []
  return runs.map((run) => run.replace(/\D/g, '')).find(({ length }) => length === CODE_DIGITS)
}

/**
 * Was nach einer Eingabe gilt. `typed`: Eine Ziffer kam dazu oder ging weg. `inserted`: Mehrere Zeichen kamen auf einmal,
 * etwa als Vorschlag der Tastatur; dann zählt nur ein ganzer Code.
 */
export function afterInput(before: string, now: string): { typed: string } | { inserted: string } {
  if (now.length <= before.length + 1) return { typed: now.replace(/\D/g, '').slice(0, CODE_DIGITS) }
  return { inserted: now.startsWith(before) ? now.slice(before.length) : now }
}
