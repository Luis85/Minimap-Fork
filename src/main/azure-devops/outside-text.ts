/**
 * Texte aus Azure DevOps sind fremd (azure-devops/03, ADR 0057): Hier werden sie zu Text, der als Markdown nichts auslöst.
 * Kein rohes HTML, keine Bilder, Links nur mit `http(s)`. Steuerzeichen und Zeichen, die die Schreibrichtung umkehren,
 * fallen weg.
 */

import { cleaned, inert, safeInline } from '../../shared/markdown/outside-text'

export { cleaned }

export const oneLine = (text: string): string => cleaned(text).replace(/\s+/g, ' ').trim()

/** Ein Wert für das Frontmatter: eine Zeile ohne HTML, Links und Bilder. `Projekt\Sprint` bleibt lesbar. */
export function safeValue(text: string): string {
  const line = oneLine(text)
  return line.replace(/\\(?=[!-/:-@[-`{-~]|$)|[<[\]]|&(?=#?\w+;)/g, inert(line))
}

const MASKED: Readonly<Record<string, string>> = { '&lt;': '<', '&#91;': '[', '&#93;': ']' }

/**
 * Die Umkehrung von `safeValue`, nur für die Anzeige als Text: `shownValue(safeValue(text))` ist `text` in einer Zeile.
 * Ein Durchgang, damit aus `\\&lt;` nie `<` wird. Auch ein von Hand geschriebener Wert bleibt eine Zeile.
 */
export const shownValue = (value: string): string =>
  oneLine(value.replace(/\\([\\[\]&])|&(?:lt|#91|#93);/g, (all, char?: string) => char ?? MASKED[all] ?? all))

/** Eine Überschrift aus fremdem Text. */
export const safeHeading = (text: string): string => safeInline(oneLine(text))

/** Ein Anzeigename als Text; leer, wenn eine Mailadresse darin steht. */
export const plainName = (name: string): string => (/\S[@\uFF20]\S/.test(cleaned(name)) ? '' : oneLine(name))

/** Ein Anzeigename für das Frontmatter. */
export const personName = (name: string): string => safeValue(plainName(name))
