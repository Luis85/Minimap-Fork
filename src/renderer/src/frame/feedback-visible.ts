/** Sichtbarer Wortlaut und mögliche GitHub-Erwähnungen im Feedback-Dialog (release/08). */

// LF und CRLF bleiben als Umbrüche erhalten. Kombinierende Akzente sind Teil des sichtbaren Worts.
const hiddenRuns = /(?:(?!\r?\n| )[\p{Cc}\p{Cf}\p{Cs}\p{Default_Ignorable_Code_Point}\p{Z}\u2800])+/gu
const hiddenCharacter = new RegExp(hiddenRuns.source, 'u')
const markerStart = '⟦'
const maxMarkerGroups = 256

interface VisiblePart {
  text: string
  marked?: true
}

/** Ob die Vorschau mindestens ein Zeichen durch seine Codepunkt-Markierung ersetzt. */
export function hasHiddenFeedbackCharacters(text: string): boolean {
  return hiddenCharacter.test(text)
}

export function hasLiteralFeedbackBracket(text: string): boolean {
  return text.includes(markerStart)
}

function markedRun(run: string): string {
  const codepoints = run.replace(/(.)\1*/gsu, (same: string, point: string, offset: number) => {
    const code = point.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')
    const count = same.length / point.length
    return `${offset ? ' ' : ''}U+${code}${count > 1 ? ` ×${count}` : ''}`
  })
  return `${markerStart}${codepoints}⟧`
}

/** Vorschautext in Anzeige-Reihenfolge. Der Wortlaut zum Senden und Kopieren bleibt beim Aufrufer. */
export function feedbackVisibleParts(text: string): VisiblePart[] {
  const escaped = text.replaceAll(markerStart, markerStart.repeat(2))
  const parts: VisiblePart[] = []
  let groups = 0
  let end = 0
  for (const { 0: run, index } of escaped.matchAll(hiddenRuns)) {
    if (++groups > maxMarkerGroups) {
      // Ein Textknoten statt Tausender Elemente.
      return [{ text: escaped.replace(hiddenRuns, markedRun) }]
    }
    if (index > end) parts.push({ text: escaped.slice(end, index) })
    parts.push({ text: markedRun(run), marked: true })
    end = index + run.length
  }
  if (end < escaped.length) parts.push({ text: escaped.slice(end) })
  return parts
}

// Der Name hat bis zu 39 ASCII-Zeichen. Einzelne Binde- und Unterstriche stehen zwischen Buchstaben oder Ziffern.
const mentionName = String.raw`@[A-Za-z0-9](?:[A-Za-z0-9]|[-_](?=[A-Za-z0-9])){0,38}(?:/[A-Za-z0-9_][A-Za-z0-9_-]*)?`
const mention = new RegExp(
  String.raw`(?<![\p{L}\p{M}\p{N}\p{Pc}@])(?<![\p{L}\p{M}\p{N}\p{Pc}][+%-])${mentionName}(?![\p{L}\p{M}\p{N}\p{Pc}@/-])`,
  'u'
)
// Nur ein zusammengehöriges Paar von Markdown-Hervorhebungen abziehen. Ein einzelner
// Unterstrich neben einem Namen kann auch zu einer Adresse oder einem Wort gehören.
const emphasis =
  /(?<![\p{L}\p{M}\p{N}\p{Pc}@])(_{1,2})(?![_\s])((?:[^_\r\n]|(?<=[\p{L}\p{N}])_(?=[\p{L}\p{N}]))+)(?<!\s)\1(?![\p{L}\p{M}\p{N}\p{Pc}@])/gu

/** Erkennt mögliche Erwähnungen mit `@` an Wortgrenzen im wörtlichen Text. */
export function hasFeedbackMention(text: string): boolean {
  if (mention.test(text)) return true
  for (const [, , words] of text.matchAll(emphasis)) {
    if (words && mention.test(words)) return true
  }
  return false
}
