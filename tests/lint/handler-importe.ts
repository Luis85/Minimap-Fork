// Kein Gesicht ruft einen Handler am Tor vorbei (agenten-zugriff/50, Plan A3): Fenster, CLI, MCP und später HTTP
// erreichen eine Operation nur über das Tor (`src/main/agent-api/gate.ts`). Die Regel nennt keine Gesichter, sondern
// die wenigen Stellen, die einen Wert aus einer Handler-Datei holen dürfen. Jede andere Datei unter `src/` ist ein
// Fund, auch ein neues Gesicht. Sie schützt vor Versehen und dem naheliegenden Umweg, nicht vor Absicht.
//
// Handler-Dateien:
// - Kern: `src/main/agent-api/handlers.ts` und jede Datei in einem Unterordner von `src/main/agent-api/`. Was sich
//   Handler mit anderen teilen und die Gesichter selbst liegen darum direkt in `src/main/agent-api/` oder unter
//   `src/main/adapters/`; ein Gesicht in einem Unterordner gälte selbst als Handler.
// - Jede andere Datei unter `src/main/`, die einen Handler anlegt: ein Objekt mit `scope` und dazu `run` oder `open`,
//   deren Werte nicht als Text, Zahl, `true` oder `false` dastehen. Keine ist das Tor (`gate.ts`) und, direkt in
//   `src/main/agent-api/`, eine Datei, deren umgebende Funktion dieselben Felder als `{ scope, run }` hereinbekommt
//   (`needsHolder`); ob sie sie auch benutzt, prüft die Regel nicht.
// - Außerhalb von `src/main/agent-api/` auch jede, die einen Typ der Handler nennt (`HANDLER_TYPES`).
// Nicht dazu zählen die Haupt-Teile `src/main/ipc/plugins/<id>/index.ts` und das Gerüst direkt in
// `src/main/ipc/plugins/`. Ein Haupt-Teil, der `operations` nennt oder selbst einen Handler zeigt, trägt ihn
// aber in sich, und `src/main/ipc/plugins/index.ts` alle: Aus diesen Dateien gilt jeder Wert als Handler, gleich unter
// welchem Namen.
//
// Einen Wert daraus holen dürfen:
// - die Handler-Dateien des Kerns untereinander, ebenso die einer Erweiterung,
// - `src/main/agent-api/index.ts` die des Kerns, nur als `export { … } from`; ein Import von dort zählt nach Herkunft,
// - `src/main/app/agent-api-parts.ts`, nur `agentApiHandlers` und nur unter `handlers` von `createAgentApiGate`,
// - der Haupt-Teil einer Kern-Erweiterung aus ihrem eigenen Ordner, nur unter `operations` und `operationsOn` von
//   `defineMainPlugin`. Eine Route derselben Datei, die den Handler ruft, ist ein Fund,
// - `src/main/ipc/plugins/index.ts` die Haupt-Teile, nur in `mainPlugins`,
// - `src/main/ipc/routes/all.ts` diese Liste, nur `mainPlugins(…)` als Argument von `switchMainPlugins`.
// Auf dem Weg an die erlaubte Stelle darf der Wert nur gerufen, gewählt (`if`, `?:`, `??`, `||`, `&&`), in ein Objekt
// gelegt und zurückgegeben werden (`passesOn`). Alles andere ist ein Fund, etwa eine Variable, eine Zuweisung oder das
// Argument einer anderen Funktion. Nur `mainPlugins` darf eine eigene Variable und `inPluginOrder` nehmen. Die genannten
// Funktionen zählen nur, wenn die Datei sie aus ihrem Modul holt und nirgends denselben Namen vergibt. Den eigenen
// Haupt-Teil und `mainPlugins` darf ihre Datei nur exportieren.
//
// Das Tor selbst (`createAgentApiGate`) holt nur `src/main/app/agent-api-parts.ts`; `src/main/agent-api/index.ts` reicht
// es weiter. `handlerFor` gibt den Handler einer Kern-Erweiterung heraus; diesen Namen nennt nur das Tor (`gate.ts`) und
// die Stelle, die ihn anbietet (`contributed-operations.ts`), und auch dort nur in ihrer Fabrik (`FACTORIES`), nicht in
// einer Zuweisung und nicht in einem `return` des Tors.
//
// Typen zählen nicht. `* as`, `export *`, `import()`, `require('…')`, `module.require('…')` und
// `import x = require('…')` gelten als alle Namen des Moduls.
//
// Grenzen: Die Regel liest Importe und Namen in `.ts`, `.mts`, `.cts`, `.tsx` und den Skripten der `.vue` unter `src/`,
// keine Typen und keine hereingereichten Funktionen. Eine Route, die denselben Dienst wie ein Handler direkt ruft, ist
// kein Fund. Unerkannt bleiben vor allem (nicht vollständig; wo sie strenger ist als nötig, steht im Ticket)
// - der Rumpf eines Handlers in einer eigenen Datei ohne die Form und ohne einen der Typen; direkt in
//   `src/main/agent-api/` auch einer, der nur die Typen nennt oder per `{ ...base, run }` entsteht,
// - ein Handler, den die Datei selbst ruft, die ihn anlegt, oder eine Handler-Datei, die ihn holen darf,
// - was das Gerüst und der Zusammenbau mit dem tun, was sie bekommen, auch ein zweites Tor in `agent-api-parts.ts`,
// - ein Handler, den das Tor über einen Zwischenschritt herausgibt oder den jemand ohne den Namen `handlerFor` holt,
//   etwa eine Hülle um `ContributedOperations`, die `handlers` mitliest,
// - ein Haupt-Teil, den seine Datei nicht als Deklaration anlegt oder anders als über seinen Namen erreicht,
// - Pfade und Namen, die nicht einfach als Text dastehen (Variable, Auswahl, `//`, Escape, `new URL(…)`,
//   `import.meta.glob`, `createRequire(…)`), das Template einer Komponente, `<script src>` und `.html`.
import { posix } from 'node:path'
import ts from 'typescript'

export const API = 'src/main/agent-api/'
export const API_INDEX = `${API}index.ts`
export const REGISTER = `${API}handlers.ts`
export const GATE_ASSEMBLY = 'src/main/app/agent-api-parts.ts'
export const GATE = `${API}gate.ts`
export const CONTRIBUTED = `${API}contributed-operations.ts`
export const PLUGIN_LIST = 'src/main/ipc/plugins/index.ts'
export const ALL_ROUTES = 'src/main/ipc/routes/all.ts'
const EXTENSION_FILE = /^src\/main\/ipc\/plugins\/[^/]+\//
const PLUGIN_FRAME = posix.dirname(PLUGIN_LIST)
/** Die Funktionen, bei denen ein Handler ankommen darf, und woher eine Datei sie holt. */
const RECEIVERS: Readonly<Record<string, readonly string[]>> = {
  createAgentApiGate: [API_INDEX, GATE],
  defineMainPlugin: [`${PLUGIN_FRAME}/define.ts`],
  switchMainPlugins: [`${PLUGIN_FRAME}/switch.ts`],
  inPluginOrder: ['src/shared/plugins/parts-by-id.ts']
}
/** Die Fabriken, in denen `handlerFor` stehen darf. */
const FACTORIES: Readonly<Record<string, string>> = {
  [GATE]: 'createAgentApiGate',
  [CONTRIBUTED]: 'createContributedOperations'
}
const HANDLER_TYPES = /\b(?:AnyOperationHandler|OperationHandlers?|StreamHandler)\b/

interface Exception {
  readonly id: string
  readonly basis: string
  /** Einzelne Importe, die sie braucht, je als `<Datei> → <Name>`. */
  readonly allowed: readonly string[]
}

/**
 * Die benannten Ausnahmen aus A3 (`.scratch/architecture/specs/zielarchitektur.md`): Sie laufen nicht durch das Tor.
 * Heute braucht keine den Import eines Handlers. Ein neuer Eintrag, auch in `allowed`, braucht zuerst eine Entscheidung
 * im Plan.
 */
export const EXCEPTIONS: readonly Exception[] = [
  { id: 'serve', basis: 'E13, E85, E98', allowed: [] },
  { id: 'autopilot', basis: 'E13, E85, E98', allowed: [] },
  { id: 'stop', basis: 'E13, E85, E98', allowed: [] },
  { id: 'token', basis: 'E13, E85, E98', allowed: [] },
  { id: 'Rückfrage zur Stufe', basis: 'E13, E85, E98', allowed: [] },
  { id: '/pair', basis: 'E206', allowed: [] },
  { id: '/health', basis: 'E206', allowed: [] },
  { id: 'Handyseite von Remote Control', basis: 'E206', allowed: [] }
]

type Files = ReadonlyMap<string, string>

/** Ein Wert aus einem anderen Modul. `uses()`: wo die Datei ihn verwendet. */
interface Import {
  readonly name: string
  readonly specifier: string
  uses(): readonly ts.Node[]
  /** `export { … } from`: reicht den Wert unter diesem Namen weiter. */
  readonly exportedAs?: string
}

/** Wo eine Datei Handler verwenden darf, in Worten und als Prüfung einer Verwendung. */
interface Place {
  readonly only: string
  holds(use: ts.Node): boolean
}

const extensionOf = (file: string) => EXTENSION_FILE.exec(file)?.[0]
const isMainPart = (file: string) => file === `${extensionOf(file)}index.ts`
const isKernelHandler = (file: string) =>
  file === REGISTER || (file.startsWith(API) && file.slice(API.length).includes('/'))

function parse(file: string, text: string): ts.SourceFile {
  const script = file.endsWith('.vue')
    ? [...text.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map((match) => match[1]).join('\n')
    : text
  return ts.createSourceFile(file, script, ts.ScriptTarget.Latest, true)
}

/** Alle Knoten unter `root`, für die `wanted` gilt. */
function nodesIn<T extends ts.Node>(root: ts.Node, wanted: (node: ts.Node) => node is T): T[] {
  const found: T[] = []
  const visit = (node: ts.Node): void => {
    if (wanted(node)) found.push(node)
    ts.forEachChild(node, visit)
  }
  visit(root)
  return found
}

/** Der Name einer Eigenschaft, auch in Anführungszeichen (`'run'`, `['run']`). */
function keyOf(name: ts.PropertyName | undefined): string | undefined {
  const plain = name && ts.isComputedPropertyName(name) ? name.expression : name
  return plain && (ts.isIdentifier(plain) || ts.isStringLiteralLike(plain)) ? plain.text : undefined
}

/** Ob ein Feld als Text, Zahl, `true` oder `false` dasteht, also keine Funktion ist; anderes zählt als möglich. */
const isPlain = (field: ts.ObjectLiteralElementLike) =>
  ts.isPropertyAssignment(field) && /^(?:['"`\d]|(?:true|false)$)/.test(unwrapped(field.initializer).getText())

/**
 * Ob ein Objekt die Form eines Handlers hat: `scope` und dazu `run` oder `open`. Direkt in `src/main/agent-api/` nicht,
 * wenn eine Funktion darum dieselben Felder hereinbekommt (`needsHolder`).
 */
function hasHandlerForm(object: ts.ObjectLiteralExpression): boolean {
  const names = object.properties.filter((field) => !isPlain(field)).map(({ name }) => keyOf(name) ?? '')
  const form = names.filter((name) => ['scope', 'run', 'open'].includes(name))
  if (!form.includes('scope') || form.length < 2) return false
  const isGiven = (at: ts.Node) =>
    ts.isFunctionLike(at) &&
    form.every((field) => at.parameters.some(({ name }) => nodesIn(name, isText).some(({ text }) => text === field)))
  return !object.getSourceFile().fileName.startsWith(API) || !ts.findAncestor(object, isGiven)
}

export function isHandlerFile(file: string, text: string): boolean {
  if (isKernelHandler(file)) return true
  // Das Tor hat eigene Prüfungen (`createAgentApiGate`, `handlerFor`); es ruft `openStream` mit ähnlichen Feldern.
  if (file === GATE) return false
  const isFrame = posix.dirname(file) === PLUGIN_FRAME
  return file.startsWith('src/main/') && !isMainPart(file) && !isFrame && showsHandler(file, text)
}

/** Ob der Text einen Handler anlegt oder, außerhalb von `src/main/agent-api/`, einen Typ der Handler nennt. */
function showsHandler(file: string, text: string): boolean {
  const namesType = !file.startsWith(API) && HANDLER_TYPES.test(text)
  if (!namesType && !(/\bscope\b/.test(text) && /\b(?:run|open)\b/.test(text))) return false
  const source = parse(file, text)
  return (
    nodesIn(source, ts.isObjectLiteralExpression).some(hasHandlerForm) ||
    (namesType && nodesIn(source, ts.isIdentifier).some((node) => HANDLER_TYPES.test(node.text)))
  )
}

const isText = (node: ts.Node): node is ts.Identifier | ts.StringLiteralLike =>
  ts.isIdentifier(node) || ts.isStringLiteralLike(node)

/** Ob jeder Wert einer Datei als Handler gilt: die Liste der Haupt-Teile und jeder, der `operations` oder Handler nennt. */
function isCarrier(file: string, text: string): boolean {
  if (file === PLUGIN_LIST) return true
  if (!isMainPart(file)) return false
  const namesOperations =
    /\boperations\b/.test(text) && nodesIn(parse(file, text), isText).some((node) => node.text === 'operations')
  return namesOperations || showsHandler(file, text)
}

const isDeclaration = (node: ts.Node): node is ts.VariableDeclaration | ts.FunctionDeclaration =>
  ts.isVariableDeclaration(node) || ts.isFunctionDeclaration(node)

/** Was in einem Haupt-Teil die `operations` trägt, in der Liste `mainPlugins`. */
function partsIn(source: ts.SourceFile): ts.Node[] {
  if (source.fileName === PLUGIN_LIST) return source.statements.filter(isMainPlugins)
  const offers = (object: ts.ObjectLiteralExpression) =>
    isArgumentOf(object, 'defineMainPlugin') && object.properties.some(({ name }) => keyOf(name) === 'operations')
  return nodesIn(source, isDeclaration).filter((declaration) =>
    nodesIn(declaration, ts.isObjectLiteralExpression).some(offers)
  )
}

/** Die Namen, die `node` selbst vergibt, auch beim Zerlegen (`const { a, b } = …`). */
const namesOf = (node: ts.Node): ts.Identifier[] =>
  'name' in node && node.name ? nodesIn(node.name as ts.Node, ts.isIdentifier) : []

/** Die Namen, unter denen ein Haupt-Teil sich mit `operations` anbietet; ohne sie leer. */
export function operationParts(file: string, text: string): string[] {
  if (!isMainPart(file) || !/\boperations\b/.test(text)) return []
  return partsIn(parse(file, text)).flatMap((part) => namesOf(part).map((name) => name.text))
}

/** Wo eine Datei ihren eigenen Haupt-Teil (oder `mainPlugins`) anders verwendet, als ihn zu exportieren. */
function ownUses(file: string, text: string): string[] {
  const source = parse(file, text)
  return partsIn(source)
    .flatMap(namesOf)
    .flatMap((name) => usesOf(name))
    .filter(({ parent }) => !ts.isExportSpecifier(parent) && !ts.isExportAssignment(parent))
    .map((use) => `${file} → ${use.getText()}, ${lineOf(source, use)}: hier nur als Export erlaubt`)
}

/** Eine Eigenschaft gleichen Namens (`x.name`, `{ name: … }`) oder `typeof name` in einem Typ, nicht der Wert selbst. */
function isOnlyAName(node: ts.Identifier): boolean {
  const { parent } = node
  if (ts.isPropertyAccessExpression(parent) || ts.isPropertyAssignment(parent)) return parent.name === node
  return ts.isTypeQueryNode(parent)
}

/** Wo die Datei den Namen verwendet, den `local` vergibt. */
const usesOf = (local: ts.Identifier) =>
  nodesIn(local.getSourceFile(), ts.isIdentifier).filter(
    (node) => node.text === local.text && node !== local && !isOnlyAName(node)
  )

function importedNames(statement: ts.ImportDeclaration, specifier: string): Import[] {
  const clause = statement.importClause
  if (!clause || clause.isTypeOnly) return []
  const bindings = clause.namedBindings
  const names: [string, ts.Identifier][] = clause.name ? [['default', clause.name]] : []
  if (bindings && ts.isNamespaceImport(bindings)) names.push(['*', bindings.name])
  if (bindings && ts.isNamedImports(bindings)) {
    const values = bindings.elements.filter((element) => !element.isTypeOnly)
    names.push(...values.map(({ propertyName, name }): [string, ts.Identifier] => [(propertyName ?? name).text, name]))
  }
  return names.map(([name, local]) => ({ name, specifier, uses: () => usesOf(local) }))
}

function forwardedNames(statement: ts.ExportDeclaration, specifier: string): Import[] {
  if (statement.isTypeOnly) return []
  const clause = statement.exportClause
  if (!clause || ts.isNamespaceExport(clause)) return [{ name: '*', specifier, uses: () => [statement] }]
  return clause.elements
    .filter((element) => !element.isTypeOnly)
    .map((element) => ({
      name: (element.propertyName ?? element.name).text,
      specifier,
      uses: () => [element],
      exportedAs: element.name.text
    }))
}

/** Lädt der Aufruf ein Modul: `import(…)`, `require(…)`, `module.require(…)` oder `import x = require(…)`? */
function isLoad(node: ts.Node): node is ts.CallExpression | ts.ExternalModuleReference {
  if (!ts.isCallExpression(node)) return ts.isExternalModuleReference(node)
  const callee = unwrapped(node.expression)
  if (callee.kind === ts.SyntaxKind.ImportKeyword) return true
  if (ts.isElementAccessExpression(callee)) {
    const key = unwrapped(callee.argumentExpression)
    return ts.isStringLiteralLike(key) && key.text === 'require'
  }
  return (ts.isPropertyAccessExpression(callee) ? callee.name : callee).getText() === 'require'
}

/** Alle Werte, die `source` aus anderen Modulen holt: `import`, `export … from`, `import()` und `require`. */
function importsOf(source: ts.SourceFile): Import[] {
  const stated = source.statements.flatMap((statement) => {
    if (!ts.isImportDeclaration(statement) && !ts.isExportDeclaration(statement)) return []
    const from = statement.moduleSpecifier
    if (!from || !ts.isStringLiteral(from)) return []
    return ts.isImportDeclaration(statement)
      ? importedNames(statement, from.text)
      : forwardedNames(statement, from.text)
  })
  const dynamic = nodesIn(source, isLoad).flatMap((call) => {
    const given = ts.isCallExpression(call) ? call.arguments[0] : call.expression
    const from = given && unwrapped(given)
    return from && ts.isStringLiteralLike(from) ? [{ name: '*', specifier: from.text, uses: () => [call] }] : []
  })
  return [...stated, ...dynamic]
}

/** Der Pfad hinter einem relativen Import oder einem ab `src/`, ohne `?…` und Endung. */
function pathOf(file: string, specifier: string): string {
  const plain = specifier.replace(/\?.*$/, '')
  const path = plain.startsWith('.')
    ? posix.join(posix.dirname(file), plain)
    : posix.normalize(plain.replace(/^(?:@|\/)src\//, 'src/'))
  return path.replace(/\/$/, '').replace(/\.[cm]?[jt]sx?$/, '')
}

/** Die Datei hinter einem Import; ein Paket ergibt `undefined`. */
function targetOf(files: Files, file: string, specifier: string): string | undefined {
  const path = pathOf(file, specifier)
  return ['.ts', '.tsx', '.mts', '.cts']
    .flatMap((end) => [`${path}${end}`, `${path}/index${end}`])
    .find((candidate) => files.has(candidate))
}

/** Ob eine Erweiterung im Hauptprozess Handler aus einem eigenen Teil daneben holt. */
const isOwnHandler = (file: string, origin: string): boolean =>
  isMainPart(file) && !isMainPart(origin) && extensionOf(file) === extensionOf(origin)

/** Wo `file` Handler aus `origin` verwenden darf; ohne Eintrag nirgends. */
function placeFor(file: string, name: string, origin: string): Place | undefined {
  if (file === GATE_ASSEMBLY && name === 'agentApiHandlers') return fieldsOf('createAgentApiGate', ['handlers'])
  if (isOwnHandler(file, origin)) return fieldsOf('defineMainPlugin', ['operations', 'operationsOn'])
  if (file === PLUGIN_LIST && isMainPart(origin))
    return { only: 'in mainPlugins', holds: (use) => staysInMainPlugins(use) }
  if (file === ALL_ROUTES && name === 'mainPlugins')
    return {
      only: 'als Argument von switchMainPlugins',
      holds: (use) => reaches(use, (node) => isArgumentOf(node, 'switchMainPlugins'))
    }
  return undefined
}

const fieldsOf = (call: string, fields: readonly string[]): Place => ({
  only: `unter ${fields.join(', ')} von ${call}`,
  holds: (use) =>
    reaches(
      use,
      (node) =>
        ts.isObjectLiteralElement(node) && fields.includes(keyOf(node.name) ?? '') && isArgumentOf(node.parent, call)
    )
})

/** Klammern und Typangaben um einen Wert (`(x)`, `x as T`, `x satisfies T`, `x!`). */
const isWrapper = (node: ts.Node) =>
  ts.isParenthesizedExpression(node) ||
  ts.isAsExpression(node) ||
  ts.isSatisfiesExpression(node) ||
  ts.isNonNullExpression(node) ||
  ts.isTypeAssertionExpression(node)

const unwrapped = (node: ts.Expression): ts.Expression => (isWrapper(node) ? unwrapped(node.expression) : node)

const PASSING: ReadonlySet<ts.SyntaxKind> = new Set([
  ts.SyntaxKind.ObjectLiteralExpression,
  ts.SyntaxKind.PropertyAssignment,
  ts.SyntaxKind.ShorthandPropertyAssignment,
  ts.SyntaxKind.SpreadAssignment,
  ts.SyntaxKind.ReturnStatement,
  ts.SyntaxKind.Block,
  ts.SyntaxKind.ArrowFunction,
  ts.SyntaxKind.MethodDeclaration
])
const CHOICES: ReadonlySet<ts.SyntaxKind> = new Set([
  ts.SyntaxKind.QuestionQuestionToken,
  ts.SyntaxKind.BarBarToken,
  ts.SyntaxKind.AmpersandAmpersandToken
])

/** Ob der Wert von `node` in seinem Elternknoten nur gerufen, gewählt, in ein Objekt gelegt oder zurückgegeben wird. */
function passesOn(node: ts.Node): boolean {
  const { parent } = node
  if (ts.isCallExpression(parent)) return parent.expression === node
  if (ts.isBinaryExpression(parent)) return CHOICES.has(parent.operatorToken.kind)
  if (ts.isConditionalExpression(parent)) return parent.condition !== node
  if (ts.isIfStatement(parent)) return parent.expression !== node
  return PASSING.has(parent.kind) || isWrapper(parent)
}

/** Ob der Wert von `use` an ein Ziel gelangt, ohne dass auf dem Weg etwas anderes ihn bekommt. */
const reaches = (use: ts.Node, isGoal: (node: ts.Node) => boolean): boolean =>
  isGoal(use) || (passesOn(use) && reaches(use.parent, isGoal))

const isMainPlugins = (node: ts.Node) =>
  ts.isFunctionDeclaration(node) && node.name?.text === 'mainPlugins' && ts.isSourceFile(node.parent)

/** Wie `reaches` für den Rumpf von `mainPlugins`: Eine Variable darin ist erlaubt, wenn auch sie dort bleibt. */
function staysInMainPlugins(use: ts.Node, seen: ReadonlySet<ts.Node> = new Set()): boolean {
  if (passesOn(use) || isArgumentOf(use, 'inPluginOrder')) return staysInMainPlugins(use.parent, seen)
  const { parent } = use
  if (!ts.isVariableDeclaration(parent) || !ts.isIdentifier(parent.name)) return isMainPlugins(parent)
  if (!ts.findAncestor(parent, isMainPlugins)) return false
  return seen.has(parent) || usesOf(parent.name).every((each) => staysInMainPlugins(each, new Set([...seen, parent])))
}

/** Ob `node` ein Argument der echten Funktion `call` ist, auch in Klammern oder mit Typangabe. */
function isArgumentOf(node: ts.Node, call: string): boolean {
  const { parent } = node
  if (isWrapper(parent)) return isArgumentOf(parent, call)
  if (!ts.isCallExpression(parent) || parent.expression === node) return false
  const callee = unwrapped(parent.expression)
  return ts.isIdentifier(callee) && callee.text === call && !isRenamed(callee)
}

/** Ob die Datei den Namen einer Funktion aus `RECEIVERS` selbst vergibt oder aus einem anderen Modul holt. */
function isRenamed(callee: ts.Identifier): boolean {
  const source = callee.getSourceFile()
  const gives = (node: ts.Node): node is ts.NamedDeclaration =>
    'name' in node &&
    !ts.isObjectLiteralElement(node) &&
    !ts.isTypeElement(node) &&
    !ts.isPropertyAccessExpression(node) &&
    node.name !== undefined
  const isReal = (node: ts.Node) => {
    if (!ts.isImportSpecifier(node) || (node.propertyName ?? node.name).text !== callee.text) return false
    const from = node.parent.parent.parent.moduleSpecifier
    const path = ts.isStringLiteral(from) ? pathOf(source.fileName, from.text) : ''
    return RECEIVERS[callee.text]?.some((file) => file === `${path}.ts` || file === `${path}/index.ts`) ?? false
  }
  return nodesIn(source, gives).some(
    (node) => node.name && ts.isIdentifier(node.name) && node.name.text === callee.text && !isReal(node)
  )
}

/**
 * Ob ein Text ein Modul aus `targets` nennen kann: Er enthält den letzten Teil eines Imports dorthin (oder
 * `/.`, `/..`) vor einem Anführungszeichen. Nur solche Dateien zu zerlegen spart über ganz `src/` viele Sekunden.
 */
function mayImport(targets: ReadonlySet<string>): (text: string) => boolean {
  const ends = [...targets].map((file) => {
    const folder = posix.basename(posix.dirname(file))
    const name = posix.basename(file).replace(/\.[cm]?tsx?$/, '')
    return name === 'index' ? `${folder}|(?:${folder}|\\.)/index` : name
  })
  const end = new RegExp(
    `(?:['"\`][./]+|/\\.\\.?/?|(?:${[...new Set(ends)].join('|')})(?:\\.[cm]?[jt]sx?)?/?(?:\\?[^'"\`]*)?)['"\`]`
  )
  return (text) => end.test(text)
}

/** Ob ein Name nur in einem Typ steht, auch als Feld eines Interfaces. */
const isInType = (node: ts.Node) =>
  !!ts.findAncestor(node, (at) => ts.isTypeNode(at) || ts.isPropertySignature(at) || ts.isMethodSignature(at))

/**
 * Wer `handlerFor` außerhalb des Tors nennt, bekäme den Handler einer Kern-Erweiterung an ihm vorbei. In einer Datei mit
 * Fabrik darf nur diese den Namen nennen, nicht in einer Zuweisung und im Tor nicht in einem `return` der Fabrik.
 */
function handlerRequests(file: string, text: string): string[] {
  if (!text.includes('handlerFor')) return []
  const source = parse(file, text)
  const factory = FACTORIES[file]
  const rule = factory ? `verlässt ${factory} nicht` : 'nur das Tor fragt danach'
  const isFactory = (node?: ts.Node) => !!node && ts.isFunctionDeclaration(node) && node.name?.text === factory
  const isReturned = (node: ts.Node) =>
    ts.isReturnStatement(node) && isFactory(ts.findAncestor(node, ts.isFunctionLike))
  const staysInside = (node: ts.Node) =>
    ts.findAncestor(node, isFactory) &&
    !ts.findAncestor(node, (at) => isAssignment(at) || (file === GATE && isReturned(at)))
  return nodesIn(source, isText)
    .filter((node) => node.text === 'handlerFor' && !isInType(node) && !(factory && staysInside(node)))
    .map((node) => `${file} → handlerFor, ${lineOf(source, node)}: ${rule}`)
}

const isAssignment = (node: ts.Node) =>
  ts.isBinaryExpression(node) &&
  node.operatorToken.kind >= ts.SyntaxKind.FirstAssignment &&
  node.operatorToken.kind <= ts.SyntaxKind.LastAssignment

const lineOf = (source: ts.SourceFile, node: ts.Node) =>
  `Zeile ${source.getLineAndCharacterOfPosition(node.getStart()).line + 1}`

/** Je Verstoß `<Datei> → <Name> aus '<Import>' (Handler: <Herkunft>)`, bei falscher Verwendung dazu die Zeile. */
export function handlerImports(files: Files, exceptions = EXCEPTIONS): string[] {
  const handlers = new Set([...files].filter(([file, text]) => isHandlerFile(file, text)).map(([file]) => file))
  const carriers = new Set([...files].filter(([file, text]) => isCarrier(file, text)).map(([file]) => file))
  const mayReach = mayImport(new Set([...handlers, ...carriers, API_INDEX, GATE]))
  const isGuarded = (target: string, name: string) =>
    handlers.has(target) || carriers.has(target) || (target === GATE && ['*', 'createAgentApiGate'].includes(name))
  const forwarded = importsOf(parse(API_INDEX, files.get(API_INDEX) ?? '')).flatMap(
    ({ name, exportedAs, specifier }) => {
      const origin = targetOf(files, API_INDEX, specifier)
      return exportedAs && origin && isGuarded(origin, name) ? [{ exportedAs, origin }] : []
    }
  )
  const excepted = new Set(exceptions.flatMap(({ allowed }) => allowed))

  const originOf = (file: string, { name, specifier }: Import) => {
    const target = targetOf(files, file, specifier)
    if (target === API_INDEX) return forwarded.find(({ exportedAs }) => name === '*' || name === exportedAs)?.origin
    return target && isGuarded(target, name) ? target : undefined
  }
  /** Was ohne Blick auf die Verwendung erlaubt ist: Handler untereinander, der Einstieg, das Tor im Zusammenbau. */
  const isFree = (file: string, { exportedAs }: Import, origin: string) => {
    if (origin === GATE) return file === GATE_ASSEMBLY || (file === API_INDEX && !!exportedAs)
    if (isKernelHandler(file) || (file === API_INDEX && exportedAs)) return origin.startsWith(API)
    return (
      !!extensionOf(file) &&
      extensionOf(file) === extensionOf(origin) &&
      [file, origin].every((each) => handlers.has(each))
    )
  }

  return [...files].flatMap(([file, text]) => {
    const requests = [...handlerRequests(file, text), ...(carriers.has(file) ? ownUses(file, text) : [])]
    if (!mayReach(text)) return requests
    const source = parse(file, text)
    const imports = importsOf(source).flatMap((each) => {
      const origin = originOf(file, each)
      if (!origin || excepted.has(`${file} → ${each.name}`) || isFree(file, each, origin)) return []
      const found = `${file} → ${each.name} aus '${each.specifier}' (${origin === GATE ? 'Tor' : 'Handler'}: ${origin})`
      const place = placeFor(file, each.name, origin)
      if (!place) return [found]
      const outside = each.uses().find((use) => !place.holds(use))
      return outside ? [`${found}, ${lineOf(source, outside)}: nur ${place.only} erlaubt`] : []
    })
    return [...requests, ...imports]
  })
}
