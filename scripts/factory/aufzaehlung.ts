/** Wörter und Aufzählungen im Text eines Commits, wie sie Menschen schreiben: `05, 06 und 08 bis 11`, `05–08`. */

/** Verbindet zwei Teile einer Aufzählung. */
export const JOINING = /^(?:[,;/+&–—-]|und|sowie|oder|plus|and|bis)$/iu
/** Meint auch alles dazwischen. */
export const RANGE = /^(?:[–—-]|bis)$/iu

/** Weiter reicht kein `05 bis 09`; mehr wäre ein Versehen. */
const LONGEST = 100
/** Beide Enden und alles dazwischen; leer, wenn es nicht aufwärts geht. */
export const through = (from: number, to: number): number[] =>
  to > from && to - from <= LONGEST ? Array.from({ length: to - from + 1 }, (_, step) => from + step) : []

/** Länger ist kein Name eines Tickets, Befunds oder Branches; fremde Commits könnten sonst beliebig viel Arbeit machen. */
const LONGEST_NAME = 200
/** Der Anfang eines Worts oder eines Teils davon, ohne den Punkt eines Satzendes. */
export const nameIn = (word: string): string => word.slice(0, LONGEST_NAME).replace(/[.-]+$/u, '')

/** Bindestriche gibt es mehrere; Gedankenstriche bleiben eigene Wörter. */
export const wordsOf = (text: string): string[] =>
  [...text.replaceAll(/[\u2010\u2011\u2212]/gu, '-').matchAll(/[\p{L}\p{N}_./#-]+|\S/gu)].map(([word]) => word)
