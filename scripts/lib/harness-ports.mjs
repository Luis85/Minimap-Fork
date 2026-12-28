// agent-harness/18: Der Typprüfer kennt die Deklaration auch nach einem Import unter anderem Namen,
// einer Kontowahl, Map.get oder await. Den Baum des laufenden Prüfteils verwenden, kein zweites Programm.
import ts from 'typescript'

const allowed = new Map([
  ['NativeAgentProvider.start', ['sessions/harness-runtime.ts']],
  ['NativeAgentProvider.review', ['sessions/harness-review.ts']],
  ['AgentTurns.startTurn', ['ports/harness-turn.ts']],
  ['OllamaApi.chat', ['adapters/ollama/run.ts', 'adapters/ollama/agent-turns.ts']]
])
const methods = new Set(['start', 'review', 'startTurn', 'chat'])
const modelPath =
  /^(?:claude\.(?:commit-suggestion|chat|sealed-review|turn|autopilot)|codex\.(?:turn|chat)|antigravity\.turn)$/
const routes = new Map([
  ['claude.commit-suggestion', 'sessions/harness-commit.ts'],
  ['codex.chat', 'adapters/codex/process.ts'],
  ['codex.turn', 'adapters/codex/agent-turns.ts']
])

/** @param {ts.Node} node */
function selection(node) {
  if (ts.isPropertyAccessExpression(node)) return { owner: node.expression, key: node.name }
  if (ts.isElementAccessExpression(node)) return { owner: node.expression, key: node.argumentExpression }
  if (ts.isBindingElement(node)) return { owner: node.parent, key: node.propertyName ?? node.name }
}

/** @param {ts.TypeChecker} checker @param {ts.Node} key */
function methodOf(checker, key) {
  if (ts.isComputedPropertyName(key)) return literal(checker, key.expression)
  if (ts.isElementAccessExpression(key.parent)) return literal(checker, key)
  return ts.isIdentifier(key) || ts.isStringLiteralLike(key) ? key.text : undefined
}

/** @param {ts.TypeChecker} checker @param {ts.Node} node */
function literal(checker, node) {
  const type = checker.getTypeAtLocation(node)
  return type.isStringLiteral() ? type.value : undefined
}

/** @param {ts.Declaration} declaration */
function portName(declaration) {
  if (!ts.isInterfaceDeclaration(declaration.parent)) return
  const path = declaration.getSourceFile().fileName.replaceAll('\\', '/')
  if (!path.includes('/src/main/ports/')) return
  return declaration.parent.name.text
}

/** @param {ts.TypeChecker} checker @param {ts.Node} owner @param {string} method */
function ports(checker, owner, method) {
  const type = checker.getNonNullableType(checker.getTypeAtLocation(owner))
  const property = checker.getPropertyOfType(type, method)
  return new Set(property?.declarations?.map(portName))
}

/** Auch umbenannte oder aus dem Port gelöste Aufrufe behalten die Signatur ihrer Methode.
 * @param {ts.TypeChecker} checker @param {ts.CallExpression} call */
function cliMethod(checker, call) {
  const declaration = checker.getResolvedSignature(call)?.declaration
  if (!declaration || !ts.isMethodSignature(declaration)) return
  if (portName(declaration) !== 'CliCalls') return
  return declaration.name.getText()
}

/** @param {ts.TypeChecker} checker @param {ts.CallExpression} call @param {string} file */
function cli(checker, call, file) {
  if (!call.arguments[0]) return
  const method = cliMethod(checker, call)
  if (!method || !['start', 'run', 'prepare'].includes(method)) return
  const path = literal(checker, call.arguments[0])
  if (path && modelPath.test(path) && routes.get(path) !== file) return 'CliCalls.' + path
}

/** @param {ts.Node} node @param {string} name */
function availability(node, name) {
  return (
    name === 'NativeAgentProvider.review' &&
    ts.isPrefixUnaryExpression(node.parent) &&
    node.parent.operator === ts.SyntaxKind.ExclamationToken
  )
}

/** @param {ts.TypeChecker} checker @param {ts.Node} node @param {string} file */
function violation(checker, node, file) {
  if (ts.isCallExpression(node)) return cli(checker, node, file)
  const selected = selection(node)
  if (!selected) return
  const method = methodOf(checker, selected.key)
  if (!method || !methods.has(method)) return
  for (const port of ports(checker, selected.owner, method)) {
    const name = port + '.' + method
    const paths = allowed.get(name)
    if (paths && !paths.includes(file) && !availability(node, name)) return name
  }
}

/** @param {ts.TypeChecker} checker @param {ts.SourceFile} file @returns {ts.Diagnostic[]} */
export function harnessErrors(checker, file) {
  const part = file.fileName.replaceAll('\\', '/').split('/src/main/')[1] ?? ''
  if (!part || file.isDeclarationFile) return []
  /** @type {ts.Diagnostic[]} */
  const errors = []
  /** @param {ts.Node} node */
  function visit(node) {
    const name = violation(checker, node, part)
    if (name)
      errors.push({
        category: ts.DiagnosticCategory.Error,
        code: 110118,
        file,
        start: node.getStart(file),
        length: node.getWidth(file),
        messageText: name + ' führt am Harness vorbei (agent-harness/18).'
      })
    ts.forEachChild(node, visit)
  }
  visit(file)
  return errors
}
