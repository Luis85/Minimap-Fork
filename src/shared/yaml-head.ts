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
  /** `failsafe` lässt jeden Wert Text (`007`, `true`), sonst gelten die Typen des Kerns von YAML 1.2. */
  schema?: 'core' | 'failsafe'
  /**
   * Die Grenze in Zeichen, wenn Minimap selbst längere Köpfe schreibt. Die gemessenen Formen wachsen gleichmäßig mit
   * der Länge: Die teuerste brauchte bei 512.000 Zeichen, der höchsten Grenze eines Lesers, drei bis fünf Sekunden,
   * neben anderen Testläufen neun.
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

function childrenOf(node: unknown): readonly unknown[] {
  if (isPair(node)) return [node.key, node.value]
  return isCollection(node) ? node.items : []
}

/**
 * Alle Knoten des Dokuments. `undefined` beim ersten Verweis oder abgelehnten Schlüssel. Ein eigener Gang statt
 * `visit`, weil das je Ebene den ganzen Weg kopiert.
 */
function nodesOf(document: Document): unknown[] | undefined {
  const nodes: unknown[] = [document.contents]
  for (const node of nodes) {
    if (isAlias(node) || (isPair(node) && isRefused(node.key))) return undefined
    for (const child of childrenOf(node)) nodes.push(child)
  }
  return nodes
}

const hasAnchor = (node: unknown): boolean => (isScalar(node) || isCollection(node)) && Boolean(node.anchor)
const hasWrittenKey = (node: unknown): boolean => isPair(node) && isCollection(node.key)

/**
 * Ob sich das Dokument ohne Verweise und abgelehnte Schlüssel und in höchstens `MAX_KEY_STEPS` umwandeln lässt, und ob
 * es doppelte Schlüssel hat. Sonst `undefined`.
 */
function inspect(document: Document): { duplicates: boolean } | undefined {
  const nodes = nodesOf(document)
  if (!nodes) return undefined
  const steps = nodes.filter(hasAnchor).length * nodes.filter(hasWrittenKey).length
  if (steps > MAX_KEY_STEPS) return undefined
  return { duplicates: nodes.some((node) => isCollection(node) && hasDuplicates(node.items)) }
}

/**
 * Das Dokument und seine Daten. `undefined`, wenn der Kopf zu lang oder fehlerhaft ist oder Direktiven, Verweise,
 * `!!merge`, eine zu lange Folge von Leer- und Kommentarzeilen (`MAX_TRIVIA`) oder als Schlüssel eine Sammlung
 * enthält, die nicht flach ist. Tags wie `!!omap`, `!!set` oder `!!binary` gelten als unbekannt: eine Warnung, ihr
 * Wert bleibt Liste, Abschnitt oder Text. `faulty` nennt mit `ignore: 'errors'`, dass der Leser Fehler oder doppelte
 * Schlüssel überging; so liest niemand den Kopf dafür ein zweites Mal.
 */
export function readYamlHead(
  yaml: string,
  { ignore, schema = 'core', maxLength = MAX_HEAD }: YamlHeadOptions = {}
): { document: Document; data: unknown; faulty: boolean } | undefined {
  if (yaml.length > maxLength) return undefined
  try {
    const tokens = tokensOf(yaml)
    if (!tokens) return undefined
    // Der `Composer` statt `parseDocument`, das den Text noch einmal läse; auch dort gilt das erste Dokument.
    const composer = new Composer({
      schema,
      // `yaml` sucht doppelte Schlüssel je Schlüssel in allen vorigen; das prüft `inspect` in einem Gang.
      uniqueKeys: false,
      // `!!omap` sucht doppelte Schlüssel schon beim Parsen je Schlüssel in allen vorigen.
      resolveKnownTags: false,
      prettyErrors: false,
      // `error` statt `warn`: Zu einem Platzhalter wie `{{path}}` schriebe `toJS` sonst eine Warnung auf die Konsole.
      logLevel: 'error'
    })
    const [document, ...more] = composer.compose(tokens, true, yaml.length)
    const found = document && inspect(document)
    if (!found) return undefined
    const faulty = more.length > 0 || document.errors.length > 0 || found.duplicates
    if (faulty && ignore !== 'errors') return undefined
    if (!ignore && document.warnings.length) return undefined
    return { document, data: document.toJS({ maxAliasCount: 0 }), faulty }
  } catch {
    // Zu tief verschachtelt für den Aufrufstapel.
    return undefined
  }
}
