/** Zeilenenden als `\n`, ohne unsichtbare Zeichen und ohne halbe Zeichen, die sich nicht als UTF-8 schreiben lassen. */
export const cleaned = (text: string): string =>
  text
    .replace(/\r\n?|[\u0085\u2028\u2029]/g, '\n')
    .replace(/\p{Cs}/gu, '\uFFFD')
    .replace(/(?![\n\t])[\p{Cc}\u200B\u202A-\u202E\u2060-\u2069\uFEFF]/gu, '')

/** Ob ein Renderer darin eine Adresse findet, die er von selbst verlinkt. */
export const hasAddress = (text: string): boolean => /:\/\/|www\./i.test(text)

/**
 * Ein Zeichen, das nichts auslöst. `<` immer als Zeichenverweis und Klammern dann, wenn der Text eine Adresse enthält:
 * Renderer, die Adressen von selbst verlinken, nehmen ein `\` dahinter mit und ließen das nächste Zeichen gelten.
 */
export const inert = (text: string) => {
  const address = hasAddress(text)
  return (char: string): string => {
    if (char === '<') return '&lt;'
    if (address && char === '[') return '&#91;'
    return address && char === ']' ? '&#93;' : `\\${char}`
  }
}

/** Fließtext in Markdown: zusätzlich ohne Hervorhebung, Code, Tabellen und Formeln, die der Text nur zufällig ergäbe. */
export const safeInline = (text: string): string =>
  text.replace(
    /\\(?=[!-/:-@[-`{-~]|\s*$)|[<[\]*`~$|]|&(?=#?\w+;)|!(?=\s*$)|_(?![\p{L}\p{N}])|(?<![\p{L}\p{N}])_/gu,
    inert(text)
  )

/** Eine fertige Zeile, die nicht als Überschrift, Liste, Zitat oder Linie beginnt. */
export const safeLineStart = (line: string): string =>
  line
    .replace(/^(?:#{1,6}(?=\s|$)|[-+](?=\s|$)|>|=+\s*$|-[-\s]+$|:(?=[-\s:]))/, String.raw`\$&`)
    .replace(/^(\d{1,9})([.)])(?=\s|$)/, String.raw`$1\$2`)

/** Die Adresse für einen Link in Markdown; `undefined`, wenn sie nicht mit `http(s)` beginnt. */
export function webAddress(raw: string): string | undefined {
  const text = cleaned(raw).trim()
  if (!/^https?:\/\//i.test(text) || !URL.canParse(text)) return undefined
  return new URL(text).href
    .replace(/[()<>\\`\s]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')}`)
    .replace(/&(?=#?\w+;)/g, '&amp;')
}
