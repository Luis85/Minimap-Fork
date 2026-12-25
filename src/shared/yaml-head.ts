/**
 * Liest das YAML im Kopf einer fremden Datei, ohne dass sie den Leser aufhalten kann: Rund 1 KB verschachtelter
 * Sammlungen als Schlüssel hielt `toJS` von `yaml` minutenlang fest, viele Schlüssel dessen Suche nach doppelten.
 * Rein, ohne Node und ohne Texte, weil das Projekt-Kit die Leser bündelt (ADR 0055).
 */
import {
  Composer,
  isAlias,
  isCollection,
  isPair,
  isScalar,
  Lexer,
  Parser,
  type CST,
  type Document,
  type YAMLMap,
  type YAMLSeq
} from 'yaml'

/** Länger liest Minimap keinen Kopf, in Zeichen, wenn der Leser nichts anderes angibt. */
const MAX_HEAD = 65_536

interface YamlHeadOptions {
  /**
   * Was der Leser übergeht: ohne Angabe nichts, `warnings` etwa unbekannte Tags, `errors` dazu jeden Fehler im YAML
   * und doppelte Schlüssel; dann gilt, was sich lesen ließ.
   */
  ignore?: 'warnings' | 'errors'
  /**
   * Die Grenze in Zeichen, wenn Minimap selbst längere Köpfe schreibt. Die gemessenen Formen wachsen gleichmäßig mit
   * der Länge: Die teuerste brauchte bei 512.000 Zeichen, der höchsten Grenze eines Lesers, rund drei Sekunden,
   * auf einem ausgelasteten Rechner sechs.
   */
  maxLength?: number
}

/** So viele Schritte darf das Umwandeln der Schlüssel zu Text kosten: je Schlüssel geht `toJS` alle Anker durch. */
const MAX_KEY_STEPS = 1_000_000

const MERGE = 'tag:yaml.org,2002:merge'

/**
 * So viele Umbrüche, Einrückungen und Kommentare dürfen aufeinander folgen, das sind bis zu 1.000 Leer- oder 500
 * Kommentarzeilen. `yaml` geht eine solche Folge je schließender Ebene und je Kommentar darin wieder durch. Eine
 * Grenze für die Tiefe reicht dafür nicht: Kommentare nach Leerzeilen brauchen keine.
 */
const MAX_TRIVIA = 1000

const isTrivia = (lexeme: string): boolean => /^[ \t\r\n#]/.test(lexeme)

/**
 * Was der Parser liest, in einem Gang. `undefined` bei einer zu langen Folge von Leer- und Kommentarzeilen und bei
 * einer Direktive (`%TAG`, `%YAML`): Ein Kopf braucht keine, und je Tag und Dokument ginge `yaml` alle `%TAG` durch.
 * Leerzeilen und `%` in einem Wert gehören für den Lexer zum Wert.
 */
function tokensOf(yaml: string): CST.Token[] | undefined {
  const parser = new Parser()
  const tokens: CST.Token[] = []
  let trivia = 0
  for (const lexeme of new Lexer().lex(yaml)) {
    trivia = isTrivia(lexeme) ? trivia + 1 : 0
    if (trivia > MAX_TRIVIA) return undefined
    for (const token of parser.next(lexeme)) {
      if (token.type === 'directive') return undefined
      tokens.push(token)
    }
  }
  return [...tokens, ...parser.end()]
}

const isBare = (node: { tag?: string; anchor?: string }): boolean => !node.tag && !node.anchor
const isSimple = (node: unknown): boolean => !node || (isScalar(node) && isBare(node))

/**
 * Eine Sammlung nur aus einfachen Werten ohne Tag und Anker, etwa der Schlüssel in `{{path}}`. Erst Sammlungen darin
 * machen `toJS` teuer, je Ebene ein Vielfaches.
 */
const isFlat = (key: YAMLMap | YAMLSeq): boolean =>
  isBare(key) && key.items.every((item) => (isPair(item) ? isSimple(item.key) && isSimple(item.value) : isSimple(item)))

/** Ein Schlüssel, den kein Kopf braucht: eine Sammlung, die nicht flach ist, oder das Zusammenführen mit `<<`. */
const isRefused = (key: unknown): boolean => (isCollection(key) ? !isFlat(key) : isScalar(key) && key.tag === MERGE)

function hasDuplicates(items: readonly unknown[]): boolean {
  const keys = items.flatMap((item) => (isPair(item) && isScalar(item.key) ? [item.key.value] : []))
  return new Set(keys).size < keys.length
}

/**
 * Ob sich das Dokument ohne Verweise und abgelehnte Schlüssel umwandeln lässt. Bricht beim ersten Fund ab. Ein
 * eigener Gang statt `visit`, weil das je Ebene den ganzen Weg kopiert.
 */
function isPlain(document: Document, uniqueKeys: boolean): boolean {
  const nodes: unknown[] = [document.contents]
  let anchors = 0
  let written = 0
  for (const node of nodes) {
    if (isAlias(node)) return false
    if ((isScalar(node) || isCollection(node)) && node.anchor) anchors++
    if (isPair(node)) {
      if (isRefused(node.key)) return false
      if (isCollection(node.key)) written++
      nodes.push(node.key, node.value)
    } else if (isCollection(node)) {
      if (uniqueKeys && hasDuplicates(node.items)) return false
      for (const item of node.items) nodes.push(item)
    }
  }
  return anchors * written <= MAX_KEY_STEPS
}

/**
 * Das Dokument und seine Daten. `undefined`, wenn der Kopf zu lang oder fehlerhaft ist oder Direktiven, Verweise,
 * `!!merge`, eine zu lange Folge von Leer- und Kommentarzeilen (`MAX_TRIVIA`) oder als Schlüssel eine Sammlung
 * enthält, die nicht flach ist. Tags wie `!!omap`, `!!set` oder `!!binary` gelten als unbekannt: eine Warnung, ihr
 * Wert bleibt Liste, Abschnitt oder Text.
 */
export function readYamlHead(
  yaml: string,
  { ignore, maxLength = MAX_HEAD }: YamlHeadOptions = {}
): { document: Document; data: unknown } | undefined {
  if (yaml.length > maxLength) return undefined
  const lenient = ignore === 'errors'
  try {
    const tokens = tokensOf(yaml)
    if (!tokens) return undefined
    // Der `Composer` statt `parseDocument`, das den Text noch einmal läse; auch dort gilt das erste Dokument.
    const composer = new Composer({
      // `yaml` sucht doppelte Schlüssel je Schlüssel in allen vorigen; das prüft `isPlain` in einem Gang.
      uniqueKeys: false,
      // `!!omap` sucht doppelte Schlüssel schon beim Parsen je Schlüssel in allen vorigen.
      resolveKnownTags: false,
      prettyErrors: false,
      // `error` statt `warn`: Zu einem Platzhalter wie `{{path}}` schriebe `toJS` sonst eine Warnung auf die Konsole.
      logLevel: lenient ? 'silent' : 'error'
    })
    const [document, ...more] = composer.compose(tokens, true, yaml.length)
    if (!document || (!lenient && more.length)) return undefined
    if (!lenient && document.errors.length) return undefined
    if (!ignore && document.warnings.length) return undefined
    if (!isPlain(document, !lenient)) return undefined
    return { document, data: document.toJS({ maxAliasCount: 0 }) }
  } catch {
    // Zu tief verschachtelt für den Aufrufstapel.
    return undefined
  }
}
