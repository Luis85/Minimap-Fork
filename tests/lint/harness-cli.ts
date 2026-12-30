/** agent-harness/18: Auch wenn ein Port fehlt, verraten feste Wege und Programmnamen den Modellstart. */
import ts from 'typescript'

const route =
  /^(?:claude\.(?:commit-suggestion|chat|sealed-review|turn|autopilot|background|background-answer)|codex\.(?:turn|chat)|antigravity\.turn)$/
const executable = /(?:^|[\\/])(?:claude|codex|ollama|agy|gemini|antigravity)(?:\.(?:exe|cmd|bat))?$/i
const adapter =
  /(?:^|\/)adapters\/(?:claude-native|claude-provider|codex|ollama|gemini-provider|electron\/codex-provider|turn-stream|platform\/claude-print-process)(?:[/.?]|$)/
const launches = new Set(['spawn', 'spawnSync', 'execFile', 'execFileSync'])
const methods = new Set(['start', 'run', 'prepare'])

// Die Adapter führen die vorbereiteten Aufträge aus. E72: Der Hintergrundweg gehört zur CLI-Sitzung.
const allowed = new Set([
  'sessions/harness-commit.ts:start:claude.commit-suggestion',
  'adapters/codex/process.ts:prepare:codex.chat',
  'adapters/codex/agent-turns.ts:prepare:codex.turn',
  'adapters/claude-cli/index.ts:prepare:claude.background'
])

function unwrap(node: ts.Node): ts.Node {
  if (ts.isParenthesizedExpression(node) || ts.isNonNullExpression(node)) return unwrap(node.expression)
  if (ts.isAsExpression(node) || ts.isTypeAssertionExpression(node) || ts.isSatisfiesExpression(node))
    return unwrap(node.expression)
  return node
}

/** Gleichnamige Konstanten in benachbarten Funktionen dürfen einander nicht verdrängen. */
function bindings(source: ts.SourceFile) {
  const values = new Map<string, Map<ts.Node, ts.Node>>()
  function set(id: ts.Identifier, value: ts.Node) {
    const scope = ts.findAncestor(id, (n) => ts.isBlock(n) || ts.isFunctionLike(n)) ?? source
    const scopes = values.get(id.text) ?? new Map<ts.Node, ts.Node>()
    scopes.set(scope, value)
    values.set(id.text, scopes)
  }
  function get(id: ts.Identifier) {
    const scopes = values.get(id.text)
    if (!scopes) return
    const scope = ts.findAncestor(id, (n) => scopes.has(n))
    if (scope) return scopes.get(scope)
  }
  return { set, get }
}

function collect(source: ts.SourceFile) {
  const values = bindings(source)
  const imports = new Set<string>()
  function visit(node: ts.Node) {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer)
      values.set(node.name, node.initializer)
    if (ts.isImportSpecifier(node) || ts.isBindingElement(node)) {
      if (node.propertyName && ts.isIdentifier(node.name)) values.set(node.name, node.propertyName)
    }
    if (ts.isImportDeclaration(node)) remember(node, imports)
    ts.forEachChild(node, visit)
  }
  visit(source)
  return { values, imports }
}

function remember(node: ts.ImportDeclaration, imports: Set<string>) {
  const clause = node.importClause
  if (!clause || clause.isTypeOnly || !ts.isStringLiteral(node.moduleSpecifier)) return
  if (!adapter.test(node.moduleSpecifier.text)) return
  if (clause.name) imports.add(clause.name.text)
  rememberBindings(clause.namedBindings, imports)
}

function rememberBindings(bindings: ts.NamedImportBindings | undefined, imports: Set<string>) {
  if (!bindings) return
  if (ts.isNamespaceImport(bindings)) imports.add(bindings.name.text)
  else for (const spec of bindings.elements) if (!spec.isTypeOnly) imports.add(spec.name.text)
}

function resolver(source: ts.SourceFile) {
  const { values, imports } = collect(source)
  function resolve(node: ts.Node, stopAtImport = false): ts.Node {
    const seen = new Set<ts.Node>()
    let value = unwrap(node)
    while (ts.isIdentifier(value) && !seen.has(value)) {
      if (stopAtImport && imports.has(value.text)) break
      seen.add(value)
      const next = values.get(value)
      if (!next) break
      value = unwrap(next)
    }
    return value
  }
  function literal(node: ts.Node) {
    const value = resolve(node)
    if (ts.isStringLiteralLike(value)) return value.text
  }
  function method(node: ts.Node) {
    const value = resolve(node)
    if (ts.isIdentifier(value)) return value.text
    if (ts.isPropertyAccessExpression(value)) return value.name.text
    if (ts.isElementAccessExpression(value)) return literal(value.argumentExpression)
  }
  function reexport(node: ts.Node, seen = new Set<ts.Node>()): boolean {
    const value = resolve(node, true)
    if (seen.has(value)) return false
    seen.add(value)
    if (ts.isIdentifier(value)) return imports.has(value.text)
    if (ts.isPropertyAccessExpression(value) || ts.isElementAccessExpression(value))
      return reexport(value.expression, seen)
    return false
  }
  return { literal, method, reexport }
}

type Resolver = ReturnType<typeof resolver>

function exported(node: ts.Node, { reexport }: Resolver) {
  if (ts.isExportAssignment(node)) return reexport(node.expression)
  if (ts.isVariableStatement(node) && node.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword))
    return node.declarationList.declarations.some((d) => d.initializer && reexport(d.initializer))
  if (!ts.isExportDeclaration(node) || node.isTypeOnly) return false
  return forwarded(node, reexport)
}

function forwarded(node: ts.ExportDeclaration, reexport: Resolver['reexport']) {
  const list = node.exportClause
  if (node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) return adapter.test(node.moduleSpecifier.text)
  return (
    list && ts.isNamedExports(list) && list.elements.some((s) => !s.isTypeOnly && reexport(s.propertyName ?? s.name))
  )
}

function printAllowed(file: string, method: string) {
  if (file === 'adapters/platform/claude-print-process.ts') return true
  if (method === 'runPrint') return file === 'adapters/gemini-provider/turns.ts'
  return file === 'adapters/platform/unix.ts'
}

function launch(file: string, call: ts.CallExpression, names: Resolver) {
  const method = names.method(call.expression)
  if (!method) return
  if (method === 'runPrint' || method === 'runClaudePrint') return printAllowed(file, method) ? undefined : method
  if (!call.arguments.length) return
  if (!methods.has(method) && !launches.has(method)) return
  const path = names.literal(call.arguments[0]!)
  if (path) return checkPath(file, method, path)
}

function checkPath(file: string, method: string, path: string) {
  if (launches.has(method)) return executable.test(path) ? method + '(' + path + ')' : undefined
  if (route.test(path) && !allowed.has(file + ':' + method + ':' + path)) return method + '(' + path + ')'
}

export function cliBypasses(source: ts.SourceFile) {
  const file = source.fileName.replaceAll('\\', '/').split('src/main/').at(-1)!
  const names = resolver(source)
  const found: string[] = []
  function visit(node: ts.Node) {
    const issue = ts.isCallExpression(node)
      ? launch(file, node, names)
      : file.startsWith('app/') && exported(node, names) && 'Adapter-Wiederexport'
    if (issue)
      found.push(
        'src/main/' +
          file +
          ':' +
          (source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1) +
          ' → ' +
          issue
      )
    ts.forEachChild(node, visit)
  }
  visit(source)
  return found
}
