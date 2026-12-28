import type { NativeStart } from '../../shared/sessions/native-provider'

/** E153: Wörtliche Muster für eine Kopie des Textes. Nie nacheinander ersetzen: Treffer können sich überdecken. */
type Patterns = readonly string[] | undefined

export function readablePatterns(patterns: Patterns): patterns is readonly string[] {
  return (
    Array.isArray(patterns) &&
    patterns.length <= 64 &&
    Array.from(patterns).every(
      (pattern: unknown) => typeof pattern === 'string' && pattern.length >= 1 && pattern.length <= 256
    )
  )
}

/** Auch ein Muster mit dem Schwärzungszeichen darf nach dem Ersetzen nirgends stehen. */
function markerFor(patterns: readonly string[]): string {
  const used = new Set(patterns.join('').split(''))
  let code = 0x2588
  while (used.has(String.fromCharCode(code))) code++
  return String.fromCharCode(code)
}

/** Sucht auch den nächsten Treffer im vorigen, etwa beide Vorkommen von "aba" in "ababa". */
function mark(text: string, patterns: readonly string[], hidden: Uint8Array): void {
  for (const pattern of patterns) {
    let end = 0
    for (let at = text.indexOf(pattern); at >= 0; at = text.indexOf(pattern, at + 1)) {
      hidden.fill(1, Math.max(at, end), at + pattern.length)
      end = at + pattern.length
    }
  }
}

function masked(text: string, hidden: Uint8Array, length: number, marker: string): string {
  let result = ''
  let from = 0
  while (from < length) {
    const next = hidden.indexOf(hidden[from] ? 0 : 1, from)
    const to = next < 0 ? length : Math.min(next, length)
    result += hidden[from] ? marker.repeat(to - from) : text.slice(from, to)
    from = to
  }
  return result
}

/**
 * Je Strom ein Puffer. Ein künftiger Treffer reicht höchstens Länge minus eins zurück. Für diesen Rest bleiben
 * Wortlaut und Markierungen erhalten: Ein schon geschwärztes Zeichen kann den nächsten Treffer beginnen.
 * Am Ende, auch nach Abbruch, liefert finish den Rest.
 */
export function redactionStream(patterns: Patterns) {
  const checked = readablePatterns(patterns) ? [...new Set(patterns)] : undefined
  const keep = checked?.length ? Math.max(...checked.map((word) => word.length)) - 1 : 0
  const marker = markerFor(checked ?? [])
  let tail = ''
  let marks = new Uint8Array()
  let redacted = false

  function consume(chunk: string, finish: boolean) {
    if (!checked) {
      redacted ||= !!chunk
      return ''
    }
    if (!checked.length) return chunk
    const text = tail + chunk
    const hidden = new Uint8Array(text.length)
    hidden.set(marks)
    mark(text, checked, hidden)
    let cut = finish ? text.length : Math.max(0, text.length - keep)
    // Ein Zeichen außerhalb der BMP nicht zwischen zwei Logeinträgen zerschneiden.
    const last = text.charCodeAt(cut - 1)
    if (!finish && last >= 0xd800 && last <= 0xdbff) cut--
    tail = text.slice(cut)
    marks = hidden.slice(cut)
    redacted ||= hidden.includes(1)
    return masked(text, hidden, cut, marker)
  }

  return {
    push: (chunk: string) => consume(chunk, false),
    finish: () => consume('', true),
    get redacted() {
      return redacted
    }
  }
}

/** Vor der Modellübergabe prüft beforePrompt die Liste. Für Protokolle gilt bei Lesefehlern kein Freitext. */
export function redact(text: string, patterns: Patterns): string {
  const stream = redactionStream(patterns)
  return stream.push(text) + stream.finish()
}

/** Die Kodierer senden auch das Verweisziel als Text. Ein geschwärztes Ziel könnte eine andere Datei
 * oder einen anderen Skill bezeichnen. In der Ablage entfällt der Verweis, beim Start bleibt er gesperrt. */
export function visibleTarget(ref: NativeStart['references'][number], mask: (text: string) => string) {
  if ('version' in ref && ref.version && mask(ref.version) !== ref.version) return false
  if ('entry' in ref) return mask(ref.entry) === ref.entry
  if (ref.kind === 'attachment') return mask(ref.name) === ref.name
  if (ref.kind === 'skill') return mask(ref.id) === ref.id
  return true
}
