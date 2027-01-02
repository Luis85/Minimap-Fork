/** Der sechsstellige Zugangscode, wie ihn jemand eintippt oder einfügt (remote-control/435). */
export const CODE_DIGITS = 6

/**
 * Der Code in einem eingefügten Text: sechs Ziffern am Stück oder als zwei Dreiergruppen. „2026-12“ ist keiner, und
 * ein Teil einer längeren Zahl auch nicht, etwa einer Telefonnummer mit Leerzeichen, Klammern oder Schrägstrich. Über
 * eine Zeile hinaus gehört keine Zahl zusammen. Ein Fehlgriff kostete einen Versuch.
 */
export function codeIn(text: string): string | undefined {
  const [, first, second] =
    /(?<![-–]|\d(?:[^\S\n]|[()/.\-–])*)(\d{3})[\s\-–]?(\d{3})(?![\d\-–]|\.\d|[^\S\n]*[/\-–]*[^\S\n]*\d)/.exec(text) ??
    []
  return first && second && first + second
}

/**
 * Was nach einer Eingabe gilt. `typed`: Eine Ziffer kam dazu oder ging weg. `inserted`: Mehrere Zeichen kamen auf einmal,
 * etwa als Vorschlag der Tastatur; dann zählt nur ein ganzer Code. Ersetzt der Vorschlag, was schon dasteht, ist der ganze
 * Inhalt der Code, auch wenn er gleich beginnt.
 */
export function afterInput(before: string, now: string): { typed: string } | { inserted: string } {
  if (now.length <= before.length + 1) return { typed: now.replace(/\D/g, '').slice(0, CODE_DIGITS) }
  const isWhole = new RegExp(`^\\d{${CODE_DIGITS}}$`).test(now)
  return { inserted: !isWhole && now.startsWith(before) ? now.slice(before.length) : now }
}
