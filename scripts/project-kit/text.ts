/** Zeilen für die Ausgabe. Kopfdaten in YAML dürfen Umbrüche tragen; in einer Liste täuschten sie weitere Zeilen vor. */

const oneLine = (text: string): string => text.replace(/\s+/gu, ' ').trim()

/** Eine Überschrift. */
export const heading = (level: 1 | 2, text: string): string => `${'#'.repeat(level)} ${oneLine(text)}`

/** Eine Listenzeile aus Teilen; leere fallen weg. */
export const listLine = (...parts: (string | null | undefined | false)[]): string =>
  `- ${parts.flatMap((part) => (part ? oneLine(part) || [] : [])).join(' · ')}`
