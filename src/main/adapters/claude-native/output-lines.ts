/**
 * Teilt die Ausgabe von Claude in Zeilen, ohne Übergroßes zu sammeln (remote-control/153): Ein gelesenes Bild steht als
 * base64 in seiner Zeile, oft doppelt. In einer langen Zeile fällt darum schon beim Lesen weg, was in einem JSON-Text
 * über `KEPT_TEXT` hinausgeht; die Zeile bleibt gültiges JSON.
 */

/** Bis zu dieser Länge bleibt eine Zeile, wie sie ist. */
const PLAIN_LINE = 512 * 1024
/**
 * So viele Zeichen bleiben von einem Text einer langen Zeile, Escapes als eines gezählt. Mehr, als jede Prüfung danach
 * annimmt (262144 für eine Änderung, 65536 für einen Befehl): Einen gekürzten Text lehnt sie ab, statt ihn zu schreiben.
 */
export const KEPT_TEXT = 300_000
/** So lang darf eine Zeile nach dem Kürzen sein, etwa mit den Bildern vieler Seiten. */
const KEPT_LINE = 16 * 1024 * 1024
/** Und so lang, wie sie ankommt: Eine Zeile ohne Ende endet hier. */
const RAW_LINE = 128 * 1024 * 1024

/** Kürzt die Texte einer Zeile, die in Teilen ankommt; ein Teil darf mitten in einem Escape enden. */
function shortened() {
  const marks = /["\\]/g
  const kept: string[] = []
  let size = 0
  let inside = false
  /** Zeichen des laufenden Texts. */
  let count = 0
  /** Begonnenes Escape: `mark` nach dem Backslash, sonst die noch fehlenden Ziffern hinter `\u`. */
  let escape: 'mark' | number = 0
  function keep(part: string) {
    if (!part) return
    kept.push(part)
    size += part.length
  }
  function outside(part: string, from: number): number {
    const quote = part.indexOf('"', from)
    const end = quote < 0 ? part.length : quote + 1
    keep(part.slice(from, end))
    inside = quote >= 0
    count = 0
    return end
  }
  /** Ein Escape bleibt ganz oder fällt ganz weg. */
  function escaped(part: string, from: number): number {
    if (count <= KEPT_TEXT) keep(part[from]!)
    if (escape === 'mark') escape = part[from] === 'u' ? 4 : 0
    else escape--
    return from + 1
  }
  function text(part: string, from: number): number {
    marks.lastIndex = from
    const found = marks.exec(part)
    const end = found ? found.index : part.length
    keep(part.slice(from, Math.min(end, from + Math.max(0, KEPT_TEXT - count))))
    count += end - from
    if (!found) return end
    if (found[0] === '"') {
      keep('"')
      inside = false
      return end + 1
    }
    count++
    escape = 'mark'
    if (count <= KEPT_TEXT) keep('\\')
    return end + 1
  }
  return {
    add(part: string) {
      let at = 0
      while (at < part.length) {
        if (!inside) at = outside(part, at)
        else at = escape === 0 ? text(part, at) : escaped(part, at)
      }
    },
    size: () => size,
    line: () => kept.join('')
  }
}

export function outputLines() {
  let plain = ''
  let long: ReturnType<typeof shortened> | undefined
  let length = 0
  function reset() {
    plain = ''
    long = undefined
    length = 0
  }
  /** `false`: Die Zeile ist zu lang. */
  function add(part: string): boolean {
    length += part.length
    if (length > RAW_LINE) return false
    if (!long && length > PLAIN_LINE) {
      long = shortened()
      long.add(plain)
      plain = ''
    }
    if (long) long.add(part)
    else plain += part
    return !long || long.size() <= KEPT_LINE
  }
  return {
    /** Die Zeilen, die mit `part` enden; `undefined`, wenn eine zu lang ist, dann ist auch der Rest verworfen. */
    read(part: string): string[] | undefined {
      const lines: string[] = []
      const parts = part.split('\n')
      for (const [index, piece] of parts.entries()) {
        if (!add(piece)) {
          reset()
          return undefined
        }
        if (index === parts.length - 1) break
        lines.push(long ? long.line() : plain)
        reset()
      }
      return lines
    },
    /** Steht noch eine Zeile ohne Ende da? */
    open: () => length > 0
  }
}
