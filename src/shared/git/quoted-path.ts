/** Namen, wie `git` sie ohne `-z` schreibt (`core.quotePath`): in Diffs, `ls-files` und `blame --porcelain`. */

const ESCAPES: Record<string, string> = { t: '\t', n: '\n', r: '\r', a: '\x07', b: '\b', f: '\f', v: '\v' }

const bytesOf = (text: string): number[] => [...new TextEncoder().encode(text)]

/** Pfade mit Sonderzeichen setzt Git in Anführungszeichen, Bytes darin als Oktalzahl; hinter Leerzeichen folgt ein Tab. */
export function unquoted(path: string): string {
  if (!path.startsWith('"')) return path.replace(/\t$/, '')
  const bytes = path
    .slice(1, path.lastIndexOf('"'))
    .split(/(\\[0-7]{3}|\\.)/)
    .flatMap((part) => {
      if (/^\\[0-7]{3}$/.test(part)) return [Number.parseInt(part.slice(1), 8)]
      return bytesOf(part.startsWith('\\') ? (ESCAPES[part.slice(1)] ?? part.slice(1)) : part)
    })
  return new TextDecoder().decode(Uint8Array.from(bytes))
}
