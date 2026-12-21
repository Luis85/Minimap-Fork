/**
 * Die eine Ersetzung für alle Vorlagen (ADR 0046). In einem Durchgang: Ein
 * Wert wird wörtlich eingesetzt und nicht noch einmal gelesen. Unbekanntes
 * bleibt stehen wie heute, ebenso eine Variable, die in dieser Vorlage nicht
 * gilt (ein späterer Schritt, etwa der Worktree, setzt sie ein).
 */
import { placeholderPattern } from './grammar'
import { variableFor } from './registry'
import type { TemplateContext, TemplateUseId } from './types'

export interface Substituted {
  text: string
  /** Die stehen gebliebenen Namen nach der Grammatik, je einmal, in der Reihenfolge im Text. */
  unknown: string[]
  /** Die IDs der eingesetzten Variablen, je einmal. */
  used: string[]
}

/** Ein Platz, an dem eine bekannte Variable ohne Wert stand. */
const EMPTY = Symbol('empty')

/**
 * Setzt die Variablen ein, die in `use` gelten. Eine bekannte Variable ohne
 * Wert ergibt einen leeren Text; Leerraum am Zeilenende, den sie hinterlässt,
 * fällt weg. Anderer Leerraum bleibt.
 */
export function substitute(text: string, use: TemplateUseId, context: TemplateContext): Substituted {
  const pieces: (string | typeof EMPTY)[] = []
  const unknown = new Set<string>()
  const used = new Set<string>()
  const pattern = placeholderPattern()
  let rest = 0
  for (let match = pattern.exec(text); match; match = pattern.exec(text)) {
    const [whole, name = ''] = match
    const variable = variableFor(name, use)
    if (!variable) {
      unknown.add(name)
      continue
    }
    pieces.push(text.slice(rest, match.index))
    const value = variable.resolve(context)
    pieces.push(value ?? EMPTY)
    used.add(variable.id)
    rest = match.index + whole.length
    if (variable.takesLineEnd) {
      const lineEnd = /^\r?\n?/.exec(text.slice(rest))?.[0] ?? ''
      rest += lineEnd.length
      pattern.lastIndex = rest
    }
  }
  pieces.push(text.slice(rest))
  return { text: joinPieces(pieces), unknown: [...unknown], used: [...used] }
}

/** Fügt die Teile zusammen und nimmt Leerraum weg, der an einem leeren Platz am Zeilenende steht. */
function joinPieces(pieces: readonly (string | typeof EMPTY)[]): string {
  if (!pieces.includes(EMPTY)) return pieces.join('')
  const strings = pieces.filter((piece): piece is string => piece !== EMPTY)
  const mark = freeMark(strings)
  const joined = pieces.map((piece) => (piece === EMPTY ? mark : piece)).join('')
  return joined.replace(new RegExp(`[ \\t]*${mark}[ \\t${mark}]*$`, 'gm'), '').replaceAll(mark, '')
}

/** Ein Zeichen aus dem privaten Bereich, das in keinem Teil vorkommt. */
function freeMark(strings: readonly string[]): string {
  for (let code = 0xe000; ; code++) {
    const mark = String.fromCharCode(code)
    if (!strings.some((piece) => piece.includes(mark))) return mark
  }
}
