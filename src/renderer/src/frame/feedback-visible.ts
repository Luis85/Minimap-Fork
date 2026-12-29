/** Sichtbarer Wortlaut und mögliche GitHub-Erwähnungen im Feedback-Dialog (release/08). */

// LF und CRLF bleiben als Umbrüche erhalten. Kombinierende Akzente sind Teil des sichtbaren Worts.
const hiddenRuns = /(?:(?!\r?\n| )[\p{Cc}\p{Cf}\p{Cs}\p{Default_Ignorable_Code_Point}\p{Z}\u2800])+/gu
const hiddenCharacter = new RegExp(hiddenRuns.source, 'u')
const hiddenRunOrBracket = new RegExp(`⟦|${hiddenRuns.source}`, 'gu')
const maxMarkerGroups = 256

interface VisiblePart {
  text: string
  marked?: true
}

/** Ob die Vorschau mindestens ein Zeichen durch seine Codepunkt-Markierung ersetzt. */
export function hasHiddenFeedbackCharacters(text: string): boolean {
  return hiddenCharacter.test(text)
}

function markedRun(run: string): string {
  const codepoints = run.replace(/(.)\1*/gsu, (same: string, point: string, offset: number) => {
    const code = point.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')
    const count = same.length / point.length
    return `${offset ? ' ' : ''}U+${code}${count > 1 ? ` ×${count}` : ''}`
  })
  return `⟦${codepoints}⟧`
}

/** Vorschautext in Anzeige-Reihenfolge. Der Wortlaut zum Senden und Kopieren bleibt beim Aufrufer. */
export function feedbackVisibleParts(text: string): VisiblePart[] {
  const parts: VisiblePart[] = []
  let groups = 0
  let end = 0
  for (const { 0: run, index } of text.matchAll(hiddenRuns)) {
    if (++groups > maxMarkerGroups) {
      // Ein Textknoten statt Tausender Spannen. Eine eingegebene öffnende Klammer wird darin verdoppelt.
      return [{ text: text.replace(hiddenRunOrBracket, (value) => (value === '⟦' ? '⟦⟦' : markedRun(value))) }]
    }
    if (index > end) parts.push({ text: text.slice(end, index) })
    parts.push({ text: markedRun(run), marked: true })
    end = index + run.length
  }
  if (end < text.length) parts.push({ text: text.slice(end) })
  return parts
}

// Ein Login hat bis zu 39 ASCII-Zeichen, und der Schrägstrich gehört zum möglichen Teamnamen.
const mention =
  /(?<![\p{L}\p{M}\p{N}\p{Pc}@])(?<![\p{L}\p{M}\p{N}\p{Pc}][+%-])@[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}(?:\/[A-Za-z0-9_][A-Za-z0-9_-]*)?(?![\p{L}\p{M}\p{N}\p{Pc}@/-])/u

/** Erkennt mögliche Erwähnungen mit `@` an Wortgrenzen im wörtlichen Text. */
export function hasFeedbackMention(text: string): boolean {
  return mention.test(text)
}
