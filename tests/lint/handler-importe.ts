// Kein Gesicht ruft einen Handler am Tor vorbei (agenten-zugriff/50, Plan A3): Fenster, CLI, MCP und später HTTP
// erreichen eine Operation nur über das Tor (`src/main/agent-api/gate.ts`). Die Regel nennt keine Gesichter, sondern
// die wenigen Stellen, die einen Wert aus einer Handler-Datei holen dürfen. Jede andere Datei unter `src/` ist ein
// Fund, auch ein Gesicht, das es heute noch nicht gibt.
//
// Handler-Dateien:
// - Kern: `src/main/agent-api/handlers.ts` und jede Datei in einem Unterordner von `src/main/agent-api/`. Was sich
//   Handler mit anderen teilen und die Gesichter selbst liegen darum direkt in `src/main/agent-api/` oder unter
//   `src/main/adapters/`; ein Gesicht in einem Unterordner gälte selbst als Handler.
// - Jede andere Datei unter `src/main/`, die einen Handler anlegt: ein Objekt mit `scope` und dazu `run` oder `open`.
// - Außerhalb von `src/main/agent-api/` auch jede, die einen Typ der Handler nennt (`HANDLER_TYPES`).
// Nicht dazu zählen die Haupt-Teile `src/main/ipc/plugins/<id>/index.ts` und das Gerüst direkt in
// `src/main/ipc/plugins/`. Ein Haupt-Teil mit `operations` trägt seine Handler aber in sich, und `mainPlugins` alle.
//
// Einen Wert daraus holen dürfen:
// - die Handler-Dateien des Kerns untereinander,
// - `src/main/agent-api/index.ts`, nur als `export { … } from`; ein Import von dort zählt nach seiner Herkunft,
// - `src/main/app/agent-api-parts.ts`, nur `agentApiHandlers` und nur unter `handlers` von `createAgentApiGate`,
// - der Haupt-Teil einer Kern-Erweiterung aus ihrem eigenen Ordner, nur unter `operations` und `operationsOn` von
//   `defineMainPlugin`. Eine Route derselben Datei, die den Handler ruft, ist ein Fund, eine Zwischenvariable oder
//   Zuweisung auf dem Weg dorthin auch,
// - `src/main/ipc/plugins/index.ts` die Haupt-Teile, nur in `mainPlugins`,
// - `src/main/ipc/routes/all.ts` diese Liste, nur `mainPlugins(…)` als Argument von `switchMainPlugins`.
// `handlerFor` gibt den Handler einer Kern-Erweiterung heraus; diesen Namen nennt nur das Tor (`gate.ts`) und die
// Stelle, die ihn anbietet (`contributed-operations.ts`).
//
// Typen zählen nicht. `* as`, `export *`, `import()`, `require('…')` und `import x = require('…')` gelten als alle
// Namen des Moduls.
//
// Grenzen: Die Regel sieht Importe und `handlerFor`, keine hereingereichten Funktionen. Eine Route, die denselben
// Dienst wie ein Handler direkt ruft, ist kein Fund. Unerkannt bleiben
// - ein Handler im Haupt-Teil oder im Gerüst selbst und einer, dessen Datei weder die Form noch einen der Typen zeigt,
// - was eine Funktion unter dem erlaubten Feld mit dem Handler tut, der ihr als Argument übergeben wird,
// - ein Modul, dessen Pfad nicht als Text im Aufruf steht (Variable, Klammer, `as`, zusammengesetzt), `import.meta.glob`,
//   ein anders benanntes `createRequire(…)` und `<script src>`.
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

/** Ob ein Objekt die Form eines Handlers hat: `scope` und dazu `run` oder `open`. */
function hasHandlerForm({ properties }: ts.ObjectLiteralExpression): boolean {
  const names = properties.flatMap(({ name }) => (name && 'text' in name ? [name.text] : []))
  return names.includes('scope') && (names.includes('run') || names.includes('open'))
}

export function isHandlerFile(file: string, text: string): boolean {
  if (isKernelHandler(file)) return true
  const isFrame = posix.dirname(file) === posix.dirname(PLUGIN_LIST)
  if (!file.startsWith('src/main/') || isMainPart(file) || isFrame) return false
  const namesType = !file.startsWith(API) && HANDLER_TYPES.test(text)
  if (!namesType && !(/\bscope\b/.test(text) && /\b(?:run|open)\b/.test(text))) return false
  const source = parse(file, text)
  return (
    nodesIn(source, ts.isObjectLiteralExpression).some(hasHandlerForm) ||
    (namesType && nodesIn(source, ts.isIdentifier).some((node) => HANDLER_TYPES.test(node.text)))
  )
}

/** Die Namen, unter denen ein Haupt-Teil sich mit `operations` anbietet; ohne sie leer. */
export function operationParts(file: string, text: string): string[] {
  if (!isMainPart(file) || !/\boperations\b/.test(text)) return []
  const offers = (object: ts.ObjectLiteralExpression) =>
    isArgumentOf(object, 'defineMainPlugin') &&
    object.properties.some(({ name }) => name && ts.isIdentifier(name) && name.text === 'operations')
  return nodesIn(parse(file, text), isDeclaration)
    .filter((declaration) => nodesIn(declaration, ts.isObjectLiteralExpression).some(offers))
    .flatMap(({ name }) => name?.getText() ?? [])
}

const isDeclaration = (node: ts.Node): node is ts.VariableDeclaration | ts.FunctionDeclaration =>
  ts.isVariableDeclaration(node) || ts.isFunctionDeclaration(node)

/** Eine Eigenschaft gleichen Namens (`x.name`, `{ name: … }`) oder `typeof name` in einem Typ, nicht der Wert selbst. */
function isOnlyAName(node: ts.Identifier): boolean {
  const { parent } = node
  if (ts.isPropertyAccessExpression(parent) || ts.isPropertyAssignment(parent)) return parent.name === node
  return ts.isTypeQueryNode(parent)
}

function importedNames(statement: ts.ImportDeclaration, specifier: string): Import[] {
  const clause = statement.importClause
  if (!clause || clause.isTypeOnly) return []
  const usesOf = (local: ts.Identifier) =>
    nodesIn(statement.parent, ts.isIdentifier).filter(
      (node) => node.text === local.text && node !== local && !isOnlyAName(node)
    )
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

const isLoad = (node: ts.Node): node is ts.CallExpression | ts.ExternalModuleReference =>
  ts.isExternalModuleReference(node) ||
  (ts.isCallExpression(node) &&
    (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
      (ts.isIdentifier(node.expression) && node.expression.text === 'require')))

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
    const from = ts.isCallExpression(call) ? call.arguments[0] : call.expression
    return from && ts.isStringLiteralLike(from) ? [{ name: '*', specifier: from.text, uses: () => [call] }] : []
  })
  return [...stated, ...dynamic]
}

/** Die Datei hinter einem relativen Import oder einem ab `src/`, ohne `?…`; ein Paket ergibt `undefined`. */
function targetOf(files: Files, file: string, specifier: string): string | undefined {
  const plain = specifier.replace(/\?.*$/, '')
  const path = plain.startsWith('.')
    ? posix.join(posix.dirname(file), plain)
    : posix.normalize(plain.replace(/^(?:@|\/)src\//, 'src/'))
  const base = path.replace(/\/$/, '').replace(/\.[jt]s$/, '')
  return [`${base}.ts`, `${base}/index.ts`].find((candidate) => files.has(candidate))
}

/** Wo `file` Handler aus `origin` verwenden darf; ohne Eintrag nirgends. */
function placeFor(file: string, name: string, origin: string): Place | undefined {
  if (file === GATE_ASSEMBLY && name === 'agentApiHandlers') return fieldsOf('createAgentApiGate', ['handlers'])
  if (isMainPart(file) && !isMainPart(origin) && extensionOf(file) === extensionOf(origin))
    return fieldsOf('defineMainPlugin', ['operations', 'operationsOn'])
  if (file === PLUGIN_LIST && isMainPart(origin)) return { only: 'in mainPlugins', holds: isInPluginList }
  if (file === ALL_ROUTES && name === 'mainPlugins')
    return {
      only: 'als Argument von switchMainPlugins',
      holds: ({ parent }) => ts.isCallExpression(parent) && isArgumentOf(parent, 'switchMainPlugins')
    }
  return undefined
}

const fieldsOf = (call: string, fields: readonly string[]): Place => ({
  only: `unter ${fields.join(', ')} von ${call}`,
  holds: (use) => isUnder(use, call, fields)
})

/** Ob `node` unter einem der Felder des Arguments von `call` steht, ohne dass auf dem Weg eine Variable es bekommt. */
function isUnder(node: ts.Node, call: string, fields: readonly string[]): boolean {
  if (ts.isSourceFile(node) || ts.isVariableDeclaration(node) || isAssignment(node)) return false
  const named = (ts.isPropertyAssignment(node) || ts.isMethodDeclaration(node)) && ts.isIdentifier(node.name)
  if (named && fields.includes(node.name.getText()) && isArgumentOf(node.parent, call)) return true
  return isUnder(node.parent, call, fields)
}

const isAssignment = (node: ts.Node) =>
  ts.isBinaryExpression(node) &&
  node.operatorToken.kind >= ts.SyntaxKind.FirstAssignment &&
  node.operatorToken.kind <= ts.SyntaxKind.LastAssignment

const isInPluginList = (node: ts.Node): boolean =>
  !ts.isSourceFile(node) &&
  ((ts.isFunctionDeclaration(node) && node.name?.text === 'mainPlugins') || isInPluginList(node.parent))

const isArgumentOf = (node: ts.Node, call: string) => {
  const { parent } = node
  return (
    ts.isCallExpression(parent) &&
    parent.expression !== node &&
    ts.isIdentifier(parent.expression) &&
    parent.expression.text === call
  )
}

/**
 * Ob ein Text ein Modul aus `targets` nennen kann: Er enthält den letzten Teil eines Imports dorthin vor einem
 * Anführungszeichen. Nur solche Dateien zu zerlegen spart über ganz `src/` viele Sekunden.
 */
function mayImport(targets: ReadonlySet<string>): (text: string) => boolean {
  const ends = [...targets].map((file) => {
    const folder = posix.basename(posix.dirname(file))
    return file.endsWith('/index.ts') ? `${folder}|(?:${folder}|\\.)/index` : posix.basename(file, '.ts')
  })
  const end = new RegExp(`(?:['"\`][./]+|(?:${[...new Set(ends)].join('|')})(?:\\.[jt]s)?/?(?:\\?[^'"\`]*)?)['"\`]`)
  return (text) => end.test(text)
}

/** Wer `handlerFor` außerhalb des Tors nennt, bekäme den Handler einer Kern-Erweiterung an ihm vorbei. */
function handlerRequests(file: string, text: string): string[] {
  if (file === GATE || file === CONTRIBUTED || !text.includes('handlerFor')) return []
  const source = parse(file, text)
  const named = (node: ts.Node): node is ts.Identifier | ts.StringLiteralLike =>
    (ts.isIdentifier(node) || ts.isStringLiteralLike(node)) && node.text === 'handlerFor'
  return nodesIn(source, named).map((node) => `${file} → handlerFor, ${lineOf(source, node)}: nur das Tor fragt danach`)
}

const lineOf = (source: ts.SourceFile, node: ts.Node) =>
  `Zeile ${source.getLineAndCharacterOfPosition(node.getStart()).line + 1}`

/** Je Verstoß `<Datei> → <Name> aus '<Import>' (Handler: <Herkunft>)`, bei falscher Verwendung dazu die Zeile. */
export function handlerImports(files: Files, exceptions = EXCEPTIONS): string[] {
  const handlers = new Set([...files].filter(([file, text]) => isHandlerFile(file, text)).map(([file]) => file))
  const carriers = new Map([...files].map(([file, text]) => [file, operationParts(file, text)] as const))
  carriers.set(PLUGIN_LIST, ['mainPlugins'])
  const carrying = [...carriers].filter(([, names]) => names.length > 0).map(([file]) => file)
  const mayReach = mayImport(new Set([...handlers, ...carrying, API_INDEX]))
  const forwarded = importsOf(parse(API_INDEX, files.get(API_INDEX) ?? '')).flatMap(({ exportedAs, specifier }) => {
    const origin = targetOf(files, API_INDEX, specifier)
    return exportedAs && origin && handlers.has(origin) ? [{ exportedAs, origin }] : []
  })
  const excepted = new Set(exceptions.flatMap(({ allowed }) => allowed))

  const originOf = (file: string, { name, specifier }: Import) => {
    const target = targetOf(files, file, specifier)
    if (!target) return undefined
    if (carriers.get(target)?.some((carrier) => name === '*' || name === carrier)) return target
    if (target !== API_INDEX) return handlers.has(target) ? target : undefined
    return forwarded.find(({ exportedAs }) => name === '*' || name === exportedAs)?.origin
  }

  return [...files].flatMap(([file, text]) => {
    const requests = handlerRequests(file, text)
    if (isKernelHandler(file) || !mayReach(text)) return requests
    const source = parse(file, text)
    const imports = importsOf(source).flatMap((each) => {
      const origin = originOf(file, each)
      if (!origin || excepted.has(`${file} → ${each.name}`)) return []
      if (file === API_INDEX && each.exportedAs) return []
      const found = `${file} → ${each.name} aus '${each.specifier}' (Handler: ${origin})`
      const place = placeFor(file, each.name, origin)
      if (!place) return [found]
      const outside = each.uses().find((use) => !place.holds(use))
      return outside ? [`${found}, ${lineOf(source, outside)}: nur ${place.only} erlaubt`] : []
    })
    return [...requests, ...imports]
  })
}
