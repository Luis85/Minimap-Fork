/**
 * Umbruch ohne DOM, für Bilder, die ohne Browser entstehen. Die Breite ist geschätzt, eher zu groß, weil das Bild je
 * System eine andere Schrift nimmt.
 */
function charWidth(char: string): number {
  if (/[ iljtfrI.,:;'|!()[\]/-]/.test(char)) return 0.36
  if (/[mwMW@%—…]/.test(char)) return 0.92
  if (/[A-ZÄÖÜ]/.test(char)) return 0.7
  return /[\u0020-\u024f]/.test(char) ? 0.58 : 1.05
}

/** Die geschätzte Breite von `text` in Pixeln. */
export const textWidth = (text: string, size: number, bold = false): number =>
  [...text].reduce((width, char) => width + charWidth(char), 0) * size * (bold ? 1.06 : 1)

type Fits = (line: string) => boolean

/** Zerlegt ein Wort, das breiter als eine Zeile ist; ein kürzeres bleibt ganz. */
function piecesOf(word: string, fits: Fits): string[] {
  const pieces = ['']
  for (const char of word) {
    const last = pieces.at(-1) ?? ''
    if (last === '' || fits(last + char)) pieces[pieces.length - 1] = last + char
    else pieces.push(char)
  }
  return pieces
}

function linesOf(text: string, fits: Fits): string[] {
  const lines: string[] = []
  for (const word of text.trim().split(/\s+/)) {
    const last = lines.at(-1)
    if (last !== undefined && fits(`${last} ${word}`)) lines[lines.length - 1] = `${last} ${word}`
    else lines.push(...piecesOf(word, fits))
  }
  return lines
}

/** Bricht `text` auf höchstens `max` Zeilen der Breite `width` um; was nicht passt, endet mit „…“. */
export function wrapText(text: string, width: number, size: number, max: number, bold = false): string[] {
  const fits: Fits = (line) => textWidth(line, size, bold) <= width
  const lines = linesOf(text, fits)
  if (lines.length <= max) return lines
  let last = lines[max - 1] ?? ''
  while (last && !fits(`${last}…`)) last = [...last].slice(0, -1).join('')
  return [...lines.slice(0, max - 1), `${last.trimEnd()}…`]
}
