/**
 * Die eine Ersetzung für alle Vorlagen (ADR 0046). In einem Durchgang: Ein
 * Wert wird wörtlich eingesetzt und nicht noch einmal gelesen. Unbekanntes
 * bleibt stehen wie heute, ebenso eine Variable, die in dieser Vorlage nicht
 * gilt (ein späterer Schritt, etwa der Worktree, setzt sie ein). Bausteine des
 * Prompt-Katalogs (`{{baustein:…}}`, cli-aufrufe/23) gelten in jeder Vorlage.
 */
import { bausteinText } from './bausteine'
import { placeholderPattern } from './grammar'
import { variableFor } from './registry'
import type { TemplateContext, TemplateUseId, TemplateVariable } from './types'

interface Substituted {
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
    const found = valueFor(name, use, context)
    if (!found) {
      unknown.add(name)
      continue
    }
    pieces.push(text.slice(rest, match.index), found.value ?? EMPTY)
    rest = match.index + whole.length
    const { variable } = found
    if (!variable) continue
    used.add(variable.id)
    if (variable.takesLineEnd) {
      const lineEnd = /^\r?\n?/.exec(text.slice(rest))?.[0] ?? ''
      rest += lineEnd.length
      pattern.lastIndex = rest
    }
  }
  pieces.push(text.slice(rest))
  return { text: joinPieces(pieces), unknown: [...unknown], used: [...used] }
}

/**
 * Der Wert zu einem Namen: ein Baustein des Katalogs (`baustein:…`, nur mit `context.texts`; nicht in `used`) oder
 * eine Variable, die in `use` gilt. `undefined`: Der Name bleibt stehen.
 */
function valueFor(
  name: string,
  use: TemplateUseId,
  context: TemplateContext
): { value: string | undefined; variable?: TemplateVariable } | undefined {
  const baustein = context.texts && bausteinText(name, context.texts)
  if (baustein !== undefined) return { value: baustein }
  const variable = variableFor(name, use)
  return variable && { value: variable.resolve(context), variable }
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
