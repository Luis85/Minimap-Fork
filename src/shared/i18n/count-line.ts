/**
 * Eine Ergebniszeile aus Zahlen und Wörtern, etwa „2 gesendet · 1 wartet“:
 * Teile mit der Zahl 0 fallen weg, die übrigen stehen in ihrer Folge.
 */
export const countLine = (parts: readonly (readonly [count: number, word: string])[]): string =>
  parts
    .filter(([count]) => count !== 0)
    .map(([count, word]) => `${count} ${word}`)
    .join(' · ')
