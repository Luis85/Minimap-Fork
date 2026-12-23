/**
 * Entwurf: Umbruch ohne DOM. Die Breite ist geschätzt, eher zu groß, weil das Bild je System eine andere Schrift nimmt.
 */
function charWidth(char: string): number {
  if (/[ iljtfrI.,:;'|!()[\]/-]/.test(char)) return 0.36
  if (/[mwMW@%—…]/.test(char)) return 0.92
  if (/[A-ZÄÖÜ]/.test(char)) return 0.7
  return /[\u0020-\u024f]/.test(char) ? 0.58 : 1.05
}

const textWidth = (text: string, size: number, bold: boolean): number =>
  [...text].reduce((width, char) => width + charWidth(char), 0) * size * (bold ? 1.06 : 1)

/** Bricht `text` auf höchstens `max` Zeilen der Breite `width` um; was nicht passt, endet mit „…“. */
export function wrapText(text: string, width: number, size: number, max: number, bold = false): string[] {
  const fits = (line: string) => textWidth(line, size, bold) <= width
  const lines: string[] = []
  let line = ''
  for (const word of text.trim().split(/\s+/)) {
    const joined = line ? `${line} ${word}` : word
    if (fits(joined)) {
      line = joined
      continue
    }
    if (line) lines.push(line)
    line = ''
    for (const char of word) {
      if (!fits(line + char)) {
        lines.push(line)
        line = ''
      }
      line += char
    }
  }
  if (line) lines.push(line)
  if (lines.length <= max) return lines
  let last = lines[max - 1] ?? ''
  while (last && !fits(`${last}…`)) last = [...last].slice(0, -1).join('')
  return [...lines.slice(0, max - 1), `${last.trimEnd()}…`]
}
