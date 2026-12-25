/**
 * Liest das YAML im Kopf einer fremden Datei, ohne dass sie den Leser aufhalten kann: Rund 1 KB verschachtelter
 * Sammlungen als Schlüssel hielt `toJS` von `yaml` minutenlang fest, viele Schlüssel dessen Suche nach doppelten.
 * Rein, ohne Node und ohne Texte, weil das Projekt-Kit die Leser bündelt (ADR 0055).
 */
import {
  Composer,
  CST,
  isAlias,
  isCollection,
  isMap,
  isPair,
  isScalar,
  isSeq,
  Lexer,
  Pair,
  Parser,
  YAMLMap,
  type Document,
  type YAMLError,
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
   * der Länge: Die teuerste, lauter schließende Klammern, brauchte bei 512.000 Zeichen, der höchsten Grenze eines
   * Lesers, zwei bis fünf Sekunden, gemessen neben anderen Testläufen.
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
 * Zählt die Werte und Schlüssel, die im Text stehen, Stück für Stück. Einem ohne Anführungszeichen schickt der Lexer
 * `CST.SCALAR` voraus, auch einem leeren in Klammern (`{a: , b}`); der zählt nicht, der leere eines Blocks (`|`) schon.
 */
function scalarCounter(): { add: (lexeme: string) => void; count: () => number } {
  let scalars = 0
  let isText = false
  let inBlock = false
  return {
    add: (lexeme) => {
      const isMark = lexeme === CST.SCALAR
      if (isText) scalars += inBlock || lexeme !== '' ? 1 : 0
      // Text im Kopf eines Blocks (`| x`) fällt für `yaml` weg, zum Teil ohne Fehler.
      else if (inBlock ? !isMark && !isTrivia(lexeme) : /^["']/.test(lexeme)) scalars++
      inBlock = !isText && (inBlock || /^[|>]/.test(lexeme))
      isText = isMark
    },
    count: () => scalars
  }
}

/**
 * Was der Parser liest, Stück für Stück; `see` bekommt vorher, was der Lexer liest. Zuletzt `undefined` bei einer zu
 * langen Folge von Leer- und Kommentarzeilen und bei einer Direktive (`%TAG`, `%YAML`): Ein Kopf braucht keine, und je
 * Tag und Dokument ginge `yaml` alle `%TAG` durch. Leerzeilen und `%` in einem Wert gehören für den Lexer zum Wert.
 */
function* tokensOf(yaml: string, see: (lexeme: string) => void): Generator<CST.Token | undefined, void> {
  const parser = new Parser()
  let trivia = 0
  for (const lexeme of new Lexer().lex(yaml)) {
    trivia = isTrivia(lexeme) ? trivia + 1 : 0
    if (trivia > MAX_TRIVIA) return yield undefined
    see(lexeme)
    for (const token of parser.next(lexeme)) {
      if (token.type === 'directive') return yield undefined
      yield token
    }
  }
  yield* parser.end()
}

/**
 * Das erste Dokument, und ob weitere folgen; die baut es nicht. `scalars`: so viele Werte und Schlüssel stehen im ganzen
 * Text. `undefined`, wenn `tokensOf` ablehnt, mit `single` auch schon beim zweiten Dokument: Jedes bis zum Ende zu
 * lesen und zu bauen kostete bei 512.000 Zeichen Sekunden.
 */
function firstDocument(
  yaml: string,
  composer: Composer,
  single: boolean
): { document: Document | undefined; more: boolean; scalars: number } | undefined {
  let documents = 0
  const written = scalarCounter()
  for (const token of tokensOf(yaml, written.add)) {
    if (!token) return undefined
    if (token.type === 'document') documents++
    if (documents > 1 && single) return undefined
    // Der Generator baut erst beim Abruf und gibt das erste Dokument frühestens mit dem zweiten heraus.
    if (documents <= 1) composer.next(token).next()
  }
  const [document] = composer.end(true, yaml.length)
  return { document, more: documents > 1, scalars: written.count() }
}

/** Eine Liste oder ein Abschnitt in Klammern, deren schließende fehlt; `yaml` hat dafür keinen eigenen Code. */
const isUnclosed = ({ message }: YAMLError): boolean => /^Flow (?:map|sequence) in block collection/.test(message)

/** Folgt auf die offene Klammer ein weiterer Listenpunkt, zöge `yaml` die übrigen zu einem zusammen. */
const BEFORE_NEXT = /[\s,]{0,200}(?:[^\s,#-]|(?![^]))/y

/** Ein unbekanntes Zeichen hinter `\\`, das wörtlich im Wert bleibt; ein zu kurzes am Ende zöge das `"` mit hinein. */
const KEPT_ESCAPE = /\\(?:[^xuU]|x[^"\s]{2}|u[^"\s]{4}|U[^"\s]{8})/y

function matchesAt(pattern: RegExp, yaml: string, at: number): boolean {
  pattern.lastIndex = at
  return pattern.test(yaml)
}

/** Überzählige Zeichen; Text dahinter ist länger als eines und fiele weg. */
const isStray = ({ pos: [at, end], message }: YAMLError, yaml: string, chars: string): boolean =>
  end - at === 1 && message.startsWith('Unexpected') && chars.includes(yaml.charAt(at))

/**
 * Fehler, bei denen trotzdem alles gelesen sein kann, was dasteht, und an seinem Platz, je mit der Prüfung dafür. Jeder
 * andere gilt als Verlust: `yaml` lässt dabei Text weg, zieht Zeilen zusammen oder hängt sie an eine andere Stelle.
 */
const KEEPS_CONTENT: {
  readonly [code in YAMLError['code']]?: (error: YAMLError, yaml: string, unclosed: boolean) => boolean
} = {
  KEY_OVER_1024_CHARS: () => true,
  // `|` und `>` stünden für einen Block, dessen Zeilen `yaml` hier zusammenzieht.
  BAD_SCALAR_START: ({ pos }, yaml) => !'|>'.includes(yaml.charAt(pos[0])),
  BAD_DQ_ESCAPE: ({ pos }, yaml) => matchesAt(KEPT_ESCAPE, yaml, pos[0]),
  // Ein Kommentar ohne Leerzeichen davor.
  MISSING_CHAR: ({ pos }, yaml) => yaml[pos[0]] === '#',
  // Nach einer offenen Klammer kann eine schließende zu ihr gehören; dann ist der Inhalt verrutscht.
  UNEXPECTED_TOKEN: (error, yaml, unclosed) => isStray(error, yaml, unclosed ? ',' : ',]}'),
  BAD_INDENT: (error, yaml) => isUnclosed(error) && matchesAt(BEFORE_NEXT, yaml, error.pos[0])
}

function losesContent(errors: readonly YAMLError[], yaml: string): boolean {
  const unclosed = errors.some(isUnclosed)
  return !errors.every((error) => KEEPS_CONTENT[error.code]?.(error, yaml, unclosed))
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

const valueOf = (node: unknown): unknown => (isScalar(node) ? node.value : null)

/** Der Name, unter dem `toJS` einen Schlüssel ablegt: `1` und `"1"` heißen gleich, ein leerer und `null` heißen `''`. */
function nameOf(key: unknown, document: Document): string {
  if (!isCollection(key)) return String(valueOf(key) ?? '')
  const alone = new YAMLMap()
  alone.items.push(new Pair(key, null))
  return Object.keys(alone.toJS(document) as object)[0] ?? ''
}

/** Die Werte unter ihrem Namen; von gleichen gilt wie bei `toJS` der letzte. */
const valuesOf = ({ items }: YAMLMap, document: Document): ReadonlyMap<string, unknown> =>
  new Map(items.map(({ key, value }) => [nameOf(key, document), value]))

/** Ob `toJS` aus beiden Knoten dasselbe macht. Es vergleicht nur so weit, wie beide gleich sind. */
function isSame(one: unknown, other: unknown, document: Document): boolean {
  if (isMap(one) && isMap(other)) {
    const [left, right] = [valuesOf(one, document), valuesOf(other, document)]
    return (
      left.size === right.size &&
      [...left].every(([name, value]) => right.has(name) && isSame(value, right.get(name), document))
    )
  }
  if (isSeq(one) && isSeq(other)) {
    const { items } = other
    return one.items.length === items.length && one.items.every((item, at) => isSame(item, items[at], document))
  }
  return !isCollection(one) && !isCollection(other) && Object.is(valueOf(one), valueOf(other))
}

/** Ob ein Abschnitt doppelte Schlüssel hat, und ob dabei ein Wert verloren geht, weil sie sich unterscheiden. */
function duplicatesIn(map: YAMLMap, document: Document): { found: boolean; lost: boolean } {
  const { items } = map
  if (items.length < 2) return { found: false, lost: false }
  const values = new Map<string, unknown>()
  let lost = false
  for (const { key, value } of items) {
    const name = nameOf(key, document)
    lost ||= values.has(name) && !isSame(values.get(name), value, document)
    values.set(name, value)
  }
  return { found: values.size < items.length, lost }
}

/** Eine Dezimalzahl als Ziffern ohne Nullen am Rand und Exponent; `undefined` für jede andere, etwa `0x1F` und `.inf`. */
function digitsOf(text: string): string | undefined {
  const [, whole, fraction = '', exponent = '0'] = /^[-+]?(\d*)\.?(\d*)(?:e([-+]?\d+))?$/i.exec(text) ?? []
  if (whole === undefined) return undefined
  const digits = (whole + fraction).replace(/^0+/, '')
  let end = digits.length
  while (digits[end - 1] === '0') end--
  return end ? `${digits.slice(0, end)}e${Number(exponent) - fraction.length + digits.length - end}` : '0'
}

/** Ob JavaScript die Zahl genau so hält, wie sie im Text steht; `12345678901234567890` würde beim Schreiben eine andere. */
function isExact(value: number, source: string): boolean {
  const digits = digitsOf(source)
  if (digits === undefined) return !Number.isFinite(value) || Number.isSafeInteger(value)
  return digits === digitsOf(String(value))
}

/** Eine Zahl, die JavaScript nicht genau hält, oder ein Schlüssel, der danach anders heißt (`1.10`, `null`, `True`). */
function isAltered(node: unknown): boolean {
  if (isPair(node)) {
    const { key } = node
    return isScalar(key) && typeof key.value !== 'string' && String(key.value ?? '') !== (key.source ?? '')
  }
  return isScalar(node) && typeof node.value === 'number' && !isExact(node.value, node.source ?? '')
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
/** Ein Wert oder Schlüssel, der im Text steht; ein leerer hat keine Länge. */
const isWritten = (node: unknown): boolean => isScalar(node) && Boolean(node.range && node.range[1] > node.range[0])
const hasWrittenKey = (node: unknown): boolean => isPair(node) && isCollection(node.key)

/**
 * Ob sich das Dokument ohne Verweise und abgelehnte Schlüssel und in höchstens `MAX_KEY_STEPS` umwandeln lässt, und ob
 * es doppelte Schlüssel hat. `scalars` zählt die Werte und Schlüssel aus dem Text, `altered` sagt, ob das Umwandeln
 * einen davon ändert oder unter doppelten einen anderen auslässt. Sonst `undefined`.
 */
function inspect(document: Document): { duplicates: boolean; altered: boolean; scalars: number } | undefined {
  const nodes = nodesOf(document)
  if (!nodes) return undefined
  const steps = nodes.filter(hasAnchor).length * nodes.filter(hasWrittenKey).length
  if (steps > MAX_KEY_STEPS) return undefined
  const duplicates = nodes.filter((node) => isMap(node)).map((map) => duplicatesIn(map, document))
  return {
    duplicates: duplicates.some(({ found }) => found),
    altered: duplicates.some(({ lost }) => lost) || nodes.some(isAltered),
    scalars: nodes.filter(isWritten).length
  }
}

/**
 * Das Dokument und seine Daten. `undefined`, wenn der Kopf zu lang oder fehlerhaft ist oder Direktiven, Verweise,
 * `!!merge`, eine zu lange Folge von Leer- und Kommentarzeilen (`MAX_TRIVIA`) oder als Schlüssel eine Sammlung
 * enthält, die nicht flach ist. Tags wie `!!omap`, `!!set` oder `!!binary` gelten als unbekannt: eine Warnung, ihr
 * Wert bleibt Liste, Abschnitt oder Text. `faulty` nennt mit `ignore: 'errors'`, dass der Leser Fehler oder doppelte
 * Schlüssel überging; so liest niemand den Kopf dafür ein zweites Mal. `lossy`: In `data` fehlt Text aus dem Kopf, steht
 * an anderer Stelle oder hat einen anderen Wert, auch wo `yaml` das nicht meldet; wer den Kopf daraus neu schreibt,
 * verlöre ihn. Von doppelten Schlüsseln gilt der letzte; sie zählen nur dazu, wenn sich ihre Werte unterscheiden.
 * Unbekannte Tags und Kommentare zählen nicht dazu.
 */
export function readYamlHead(
  yaml: string,
  { ignore, schema = 'core', maxLength = MAX_HEAD }: YamlHeadOptions = {}
): { document: Document; data: unknown; faulty: boolean; lossy: boolean } | undefined {
  if (yaml.length > maxLength) return undefined
  try {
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
    const first = firstDocument(yaml, composer, ignore !== 'errors')
    const document = first?.document
    const found = document && inspect(document)
    if (!found) return undefined
    const faulty = first.more || document.errors.length > 0 || found.duplicates
    if (faulty && ignore !== 'errors') return undefined
    if (!ignore && document.warnings.length) return undefined
    const lossy = found.altered || found.scalars < first.scalars || losesContent(document.errors, yaml)
    return { document, data: document.toJS({ maxAliasCount: 0 }), faulty, lossy }
  } catch {
    // Zu tief verschachtelt für den Aufrufstapel.
    return undefined
  }
}
