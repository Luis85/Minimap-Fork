/**
 * Worauf ein Werkzeug-Aufruf im Transkript zielt: Datei, Befehl, Suchmuster oder Adresse, als eine kurze Zeile für die
 * Leseansicht. Die Eingabe schrieb ein Modell: Nur Text zählt, und bekannte Formen von Geheimnissen sind maskiert.
 */
import { entryInside } from '../../../shared/path-containment'
import { maskText } from '../../../shared/util/mask-secrets'

/** Felder der Eingabe, die das Ziel nennen, das genaueste zuerst: `Grep` hat `pattern` und dazu oft `path`. */
const TARGET_FIELDS = ['file_path', 'notebook_path', 'command', 'pattern', 'url', 'query', 'path'] as const
const PATH_FIELDS: ReadonlySet<string> = new Set(['file_path', 'notebook_path', 'path'])

const MAX_LENGTH = 200

/** Eine Zeile. Unsichtbare Zeichen fallen ganz weg: Ein Leerraum an ihrer Stelle versteckte ein Geheimnis vor der Maske. */
export const oneLine = (text: string): string =>
  text
    .replace(/[\s\p{Zl}\p{Zp}]+/gu, ' ')
    .replace(/\p{C}+/gu, '')
    .trim()

/** Ein Pfad im Ordner der Session relativ zu ihm. Das Transkript kann von einem anderen System sein: Der Ordner sagt, wie Pfade dort aussehen. */
function shortPath(path: string, cwd: string): string {
  const platform = /^([a-z]:[\\/]|\\\\)/i.test(cwd) ? 'win32' : 'posix'
  return entryInside(cwd, path, platform) || path
}

/** Höchstens `limit` Zeichen, die Auslassung mitgezählt. */
export function shortened(text: string, limit: number): string {
  if (text.length <= limit) return text
  // Kein halbes Zeichenpaar vor der Auslassung.
  return text.slice(0, limit - 1).replace(/[\ud800-\udbff]$/, '') + '…'
}

/** Das Ziel aus der Eingabe eines Aufrufs; `undefined`, wenn sie keines nennt. `cwd` ist der Ordner der Session. */
export function toolTarget(input: Record<string, unknown>, cwd: string | undefined): string | undefined {
  for (const field of TARGET_FIELDS) {
    const value = input[field]
    const text = typeof value === 'string' ? oneLine(value) : ''
    if (!text) continue
    // Erst maskieren, dann kürzen: Einen abgeschnittenen Schlüssel erkennt kein Muster mehr.
    return shortened(maskText(cwd && PATH_FIELDS.has(field) ? shortPath(text, cwd) : text), MAX_LENGTH)
  }
  return undefined
}
