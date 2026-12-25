/**
 * Liest das YAML im Kopf einer fremden Datei, ohne dass sie den Leser aufhalten kann: Rund 1 KB verschachtelter
 * Sammlungen als Schlüssel hielt `toJS` von `yaml` minutenlang fest, viele Schlüssel dessen Suche nach doppelten.
 * Rein, ohne Node und ohne Texte, weil das Projekt-Kit die Leser bündelt (ADR 0055).
 */
import { isAlias, isCollection, isPair, isScalar, parseDocument, type Document, type YAMLMap, type YAMLSeq } from 'yaml'

/** Länger liest Minimap keinen Kopf, in Zeichen, wenn der Leser nichts anderes angibt. */
const MAX_HEAD = 65_536

interface YamlHeadOptions {
  /** `failsafe` lässt jeden Wert Text; ohne Angabe `core`. */
  schema?: 'core' | 'failsafe'
  /**
   * Was der Leser übergeht: ohne Angabe nichts, `warnings` etwa unbekannte Tags, `errors` dazu jeden Fehler im YAML
   * und doppelte Schlüssel; dann gilt, was sich lesen ließ.
   */
  ignore?: 'warnings' | 'errors'
  /**
   * Die Grenze in Zeichen, wenn Minimap selbst längere Köpfe schreibt. Der Aufwand wächst mit der Länge: bei 400.000
   * Zeichen höchstens rund fünf Sekunden.
   */
  maxLength?: number
}

/** So viele Schritte darf das Umwandeln der Schlüssel zu Text kosten: je Schlüssel geht `toJS` alle Anker durch. */
const MAX_KEY_STEPS = 1_000_000

const isSimple = (node: unknown): boolean => !node || isScalar(node)

/**
 * Eine Sammlung nur aus einfachen Werten, etwa der Schlüssel in `{{path}}`. Erst Sammlungen darin machen `toJS`
 * teuer, je Ebene ein Vielfaches.
 */
const isFlat = (key: YAMLMap | YAMLSeq): boolean =>
  key.items.every((item) => (isPair(item) ? isSimple(item.key) && isSimple(item.value) : isSimple(item)))

/** Ein Schlüssel, den `toJS` teuer umwandelt: eine verschachtelte Sammlung oder das Zusammenführen mit `<<`. */
const isCostly = (key: unknown): boolean =>
  isCollection(key) ? !isFlat(key) : isScalar(key) && typeof key.value === 'symbol'

/** Ein Schlüssel, den `toJS` zu Text macht: eine Sammlung oder ein Wert wie `!!binary`. */
const isWritten = (key: unknown): boolean =>
  isCollection(key) || (isScalar(key) && typeof key.value === 'object' && key.value !== null)

function hasDuplicates(items: readonly unknown[]): boolean {
  const keys = items.flatMap((item) => (isPair(item) && isScalar(item.key) ? [item.key.value] : []))
  return new Set(keys).size < keys.length
}

/**
 * Ob sich das Dokument ohne Verweise und teure Schlüssel umwandeln lässt. Bricht beim ersten Fund ab. Ein eigener Gang
 * statt `visit`, weil das je Ebene den ganzen Weg kopiert.
 */
function isPlain(document: Document, uniqueKeys: boolean): boolean {
  const nodes: unknown[] = [document.contents]
  let anchors = 0
  let written = 0
  for (const node of nodes) {
    if (isAlias(node)) return false
    if ((isScalar(node) || isCollection(node)) && node.anchor) anchors++
    if (isPair(node)) {
      if (isCostly(node.key)) return false
      if (isWritten(node.key)) written++
      nodes.push(node.key, node.value)
    } else if (isCollection(node)) {
      if (uniqueKeys && hasDuplicates(node.items)) return false
      for (const item of node.items) nodes.push(item)
    }
  }
  return anchors * written <= MAX_KEY_STEPS
}

/**
 * Das Dokument und seine Daten. `undefined`, wenn der Kopf zu lang oder fehlerhaft ist oder Verweise,
 * verschachtelte Sammlungen als Schlüssel oder `<<` enthält.
 */
export function readYamlHead(
  yaml: string,
  { schema = 'core', ignore, maxLength = MAX_HEAD }: YamlHeadOptions = {}
): { document: Document; data: unknown } | undefined {
  if (yaml.length > maxLength) return undefined
  const lenient = ignore === 'errors'
  try {
    // `yaml` sucht doppelte Schlüssel je Schlüssel in allen vorigen; das prüft `isPlain` in einem Gang.
    const document = parseDocument(yaml, {
      schema,
      uniqueKeys: false,
      prettyErrors: false,
      logLevel: lenient ? 'silent' : 'warn'
    })
    if (!lenient && document.errors.length) return undefined
    if (!ignore && document.warnings.length) return undefined
    if (!isPlain(document, !lenient)) return undefined
    return { document, data: document.toJS({ maxAliasCount: 0 }) }
  } catch {
    // Zu tief verschachtelt für den Aufrufstapel.
    return undefined
  }
}
