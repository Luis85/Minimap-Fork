/** Wörter und Aufzählungen im Text eines Commits, wie sie Menschen schreiben: `05, 06 und 08 bis 11`, `05–08`, `05..08`. */

/** Verbindet zwei Teile einer Aufzählung. */
export const JOINING = /^(?:[,;/+&–—-]|\.\.|und|sowie|oder|plus|and|bis|to|through)$/iu
/** Meint auch alles dazwischen. */
export const RANGE = /^(?:[–—-]|\.\.|bis|to|through)$/iu

/** Weiter reicht kein `05 bis 09`; mehr wäre ein Versehen. */
const LONGEST = 100
/** Beide Enden und alles dazwischen; leer, wenn es nicht aufwärts geht. */
export const through = (from: number, to: number): number[] =>
  to > from && to - from <= LONGEST ? Array.from({ length: to - from + 1 }, (_, step) => from + step) : []

/** Länger ist kein Name eines Tickets, Befunds oder Branches; fremde Commits könnten sonst beliebig viel Arbeit machen. */
const LONGEST_NAME = 200
/** Der Anfang eines Worts oder eines Teils davon, ohne den Punkt eines Satzendes. */
export const nameIn = (word: string): string => word.slice(0, LONGEST_NAME).replace(/[.-]+$/u, '')

/** `kasse/{04,05}` und `FACTORY-(49, 50)`: Die Klammer teilt nur den Vorsatz. */
const SHARED = /(?<=[/-])[([{]([^()[\]{}]{1,200})[)\]}]/gu

/** Bindestriche gibt es mehrere; Gedankenstriche und `..` sind eigene Wörter. */
export const wordsOf = (text: string): string[] => {
  const plain = text
    .replaceAll(/[\u2010\u2011\u2212]/gu, '-')
    .replaceAll(/\.{2,}|…/gu, ' .. ')
    .replaceAll(SHARED, '$1')
  return [...plain.matchAll(/\.\.|[\p{L}\p{N}_./#-]+|\S/gu)].map(([word]) => word)
}

/** So weit reicht, was ein Satz weiter vorn genannt hat: `FACTORY-49 (Bon) und 50 (Storno)`. */
export const paragraphsOf = (text: string): string[] => text.split(/\n{2,}/u)

/** Danach war die Zahl davor keine Menge: `kasse/04, dann 05 gemergt`. */
const NO_AMOUNT =
  /^(?:und|sowie|oder|plus|and|bis|to|through|in|into|nach|auch|dazu|gemergt|gebaut|merged|built|fertig|behoben|fixed|erledigt|done|geliefert|umgesetzt|eingebaut)$/iu
/** Ob eine Zahl eher eine Menge ist, wie in `12 Tests`; mit führender Null ist sie es nie. */
export const isAmount = (number: string, after: string): boolean =>
  !/^#?0/u.test(number) && /^[\p{L}%€]/u.test(after) && !NO_AMOUNT.test(after)
