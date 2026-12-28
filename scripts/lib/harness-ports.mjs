// agent-harness/18: Der Typprüfer kennt die Deklaration auch nach einem Import unter anderem Namen,
// einer Kontowahl, Map.get oder await. Den Baum des laufenden Prüfteils verwenden, kein zweites Programm.
import ts from 'typescript'

import { cliAllowed, cliMethods, modelRoute, portFiles, printCall } from './harness-policy.mjs'

const methods = new Set([
  ...Array.from(portFiles.keys(), (name) => name.slice(name.indexOf('.') + 1)),
  ...cliMethods,
  'printClaude'
])

/** @param {ts.Node} node */
function selection(node) {
  if (ts.isPropertyAccessExpression(node)) return { owner: node.expression, key: node.name }
  if (ts.isElementAccessExpression(node)) return { owner: node.expression, key: node.argumentExpression }
  if (ts.isBindingElement(node)) return { owner: node.parent, key: node.propertyName ?? node.name }
}

/** @param {ts.TypeChecker} checker @param {ts.Node} key */
function methodsOf(checker, key) {
  if (ts.isComputedPropertyName(key)) return keys(checker, key.expression)
  if (ts.isElementAccessExpression(key.parent)) return keys(checker, key)
  return ts.isIdentifier(key) || ts.isStringLiteralLike(key) ? [key.text] : []
}

/** Auch keyof und eingeschränkte Typparameter können mehrere Portmethoden bezeichnen.
 * @param {ts.TypeChecker} checker @param {ts.Node} node */
function keys(checker, node) {
  const type = checker.getTypeAtLocation(node)
  const bound = checker.getBaseConstraintOfType(type) ?? type
  const choices = bound.isUnion() ? bound.types : [bound]
  return choices.flatMap((choice) => (choice.isStringLiteral() ? [choice.value] : []))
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
  const arg = call.arguments[0]
  if (!arg) return
  const method = cliMethod(checker, call)
  if (!method || !cliMethods.has(method)) return
  const type = checker.getTypeAtLocation(arg)
  const path = type.isStringLiteral() ? type.value : undefined
  if (path !== undefined && !modelRoute(path)) return
  if (cliAllowed(file, method, path)) return
  if (internalPrepare(file, method, call, arg)) return
  return 'CliCalls.' + (path ?? method + '(variabel)')
}

/** Der Startdienst bereitet seinen eigenen Parameter intern vor.
 * @param {string} file @param {string} method @param {ts.CallExpression} call @param {ts.Expression} arg */
function internalPrepare(file, method, call, arg) {
  if (file !== 'cli-calls/index.ts' || method !== 'prepare') return false
  if (!ts.isIdentifier(arg) || arg.text !== 'path' || call.expression.getText() !== 'prepare') return false
  return ts.findAncestor(call, (node) => ts.isMethodDeclaration(node) && ['start', 'run'].includes(node.name.getText()))
}

/** @param {ts.Node} node */
function negated(node) {
  return ts.isPrefixUnaryExpression(node.parent) && node.parent.operator === ts.SyntaxKind.ExclamationToken
}

/** Die beiden MCP-Hüllen reichen den vorhandenen Prozess mit Umgebung und Token weiter.
 * @param {ts.Node} node @param {string} file */
function printAccess(node, file) {
  const parent = node.parent
  if (ts.isCallExpression(parent) && parent.expression === node) return printCall(file, parent.arguments[0]?.getText())
  if (negated(node)) return true
  return file === 'mcp-endpoint/environment.ts' && printBinding(node)
}

/** @param {ts.Node} node */
function printBinding(node) {
  if (!ts.isBindingElement(node)) return false
  return ts.isIdentifier(node.name) && node.name.text === 'printClaude' && !node.propertyName
}

/** @param {ts.Node} node @param {string} file @param {string | undefined} port
 * @param {string} method @param {boolean} ambiguous */
function forbidden(node, file, port, method, ambiguous) {
  if (port === 'CliCalls') return ambiguous && cliMethods.has(method)
  const name = port + '.' + method
  if (name === 'ClaudeProcess.printClaude') return !printAccess(node, file)
  if (name === 'NativeAgentProvider.review' && negated(node)) return false
  const paths = portFiles.get(name)
  return paths && !paths.includes(file)
}

/** @param {ts.TypeChecker} checker @param {ts.Node} node @param {string} file */
function violation(checker, node, file) {
  if (ts.isCallExpression(node)) return cli(checker, node, file)
  const selected = selection(node)
  if (!selected) return
  const keys = methodsOf(checker, selected.key)
  for (const method of keys) {
    if (!methods.has(method)) continue
    for (const port of ports(checker, selected.owner, method)) {
      if (forbidden(node, file, port, method, keys.length > 1)) return port + '.' + method
    }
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
