/** agent-harness/18, Zielarchitektur A6, A8 und E72. Geprüft werden beide Seiten der Ports:
 * die Adapterimporte und der Zugriff auf die laufenden Methoden (auch als Funktionswert).
 * Ein Import nur für Typen, Login, Konten, Modelle oder Befehlsvorschau startet noch kein Modell. */
import { posix } from 'node:path'
import ts from 'typescript'
import { cliBypasses } from './harness-cli'

const main = 'src/main/'

// A8, E72: Start und Attach im Terminal sowie die CLI im Hintergrund für Autopilot und
// Workflow-Zustellung sind Terminal-Sessions. Die Antwort setzt dieselbe CLI-Session fort.
const terminal = new Map([
  ['terminal/start-terminal.ts', 'claude.terminal'],
  ['ipc/routes/terminal.ts', 'claude.terminal'],
  ['adapters/codex/terminal.ts', 'codex.terminal'],
  ['adapters/gemini-provider/interactive.ts', 'antigravity.terminal'],
  ['adapters/claude-cli/index.ts', 'claude.background'],
  ['adapters/claude-provider/background-turns.ts', 'claude.background-answer']
])

// Der Zusammenbau stellt die Adapter bereit. Er darf ihre Modellmethoden nicht selbst aufrufen.
const wiring = new Map<string, readonly string[]>([
  ['app/agent-api-host-parts.ts', ['claude-native']],
  ['app/claude-host-parts.ts', ['claude-provider']],
  ['app/native-host-parts.ts', ['electron/codex-provider']],
  ['app/ollama-host-parts.ts', ['ollama']],
  ['app/host-parts.ts', ['codex/agent', 'gemini-provider', 'codex/terminal']],
  ['app/account-parts.ts', ['codex/account']],
  // Interne Bausteine für den Adapter, ohne einen zusätzlichen Einstieg aus der Fachlogik.
  [
    'adapters/electron/codex-provider.ts',
    ['codex/access', 'codex/catalogue', 'codex/credentials', 'codex/plan-login', 'codex/process', 'codex/provider']
  ],
  ['adapters/claude-native/index.ts', ['claude-provider/turn-settings']],
  ['adapters/claude-provider/turn-output.ts', ['turn-stream']],
  ['adapters/gemini-provider/turn-output.ts', ['turn-stream']],
  ['adapters/claude-provider/turns.ts', ['claude-native/access']],
  ['adapters/claude-provider/auth.ts', ['claude-native/access']],
  ['adapters/claude-provider/background-turns.ts', ['claude-native/access', 'claude-native/request']],
  ['adapters/claude-account/index.ts', ['claude-native/access']],
  // get_usage und Login sind Steueranfragen, keine Modellläufe.
  ['adapters/quota/claude.ts', ['claude-native/access', 'claude-native/request']]
])

const adapters =
  /^(?:claude-native|claude-provider|codex|ollama|gemini-provider|electron\/codex-provider|turn-stream)(?:\/|$)/
function adapter(file: string, specifier: string) {
  const resolved = specifier.startsWith('.')
    ? posix.join(main, posix.dirname(file), specifier).replace(/^src\/main\//, '')
    : specifier.replace(/^@?src\/main\//, '')
  if (!resolved.startsWith('adapters/')) return
  const path = resolved
    .slice('adapters/'.length)
    .replace(/\.[cm]?[jt]s$/, '')
    .replace(/\/index$/, '')
  if (!adapters.test(path) || wiring.get(file)?.includes(path)) return
  // Die Implementierung hinter dem Port darf ihre eigenen Teile zusammensetzen.
  if (file.startsWith('adapters/' + path.split('/')[0] + '/') && !path.startsWith('electron/')) return
  return path
}

function imported(node: ts.Node) {
  if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) return node.moduleSpecifier
  if (ts.isExternalModuleReference(node)) return node.expression
  if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) return node.argument.literal
  if (ts.isCallExpression(node) && ['import', 'require'].includes(node.expression.getText())) return node.arguments[0]
}

function unwrap(node: ts.Node): ts.Node {
  while (
    ts.isParenthesizedExpression(node) ||
    ts.isNonNullExpression(node) ||
    ts.isTypeAssertionExpression(node) ||
    ts.isAsExpression(node) ||
    ts.isSatisfiesExpression(node)
  )
    node = node.expression
  return node
}

/** Ein dynamischer Schlüssel an einem Modellport darf keinen Methodenaufruf verbergen. */
function keyOf(node: ts.Node) {
  const key = unwrap(node)
  return ts.isStringLiteralLike(key) ? key.text : undefined
}

function member(node: ts.Node) {
  if (ts.isPropertyAccessExpression(node)) return { name: node.name.text, owner: node.expression }
  if (ts.isElementAccessExpression(node)) return { name: keyOf(node.argumentExpression), owner: node.expression }
  if (ts.isBindingElement(node) && ts.isObjectBindingPattern(node.parent)) return bindingMember(node)
}

function bindingMember(node: ts.BindingElement) {
  const source = node.parent.parent
  const name = node.propertyName ?? node.name
  const owner = ts.isVariableDeclaration(source) && source.initializer ? source.initializer : node.parent
  if (ts.isComputedPropertyName(name)) return { name: keyOf(name.expression), owner }
  if (ts.isIdentifier(name) || ts.isStringLiteral(name)) return { name: name.text, owner }
}

function pathOf(node: ts.Node) {
  const call = node.parent
  if (!ts.isCallExpression(call) || call.expression !== node) return
  const path = call.arguments[0]
  return path && ts.isStringLiteralLike(path) ? path.text : undefined
}

function controlPath(method: string, path: string | undefined) {
  return (
    method === 'prepare' &&
    !!path &&
    /^(?:claude\.sign-in|codex\.(?:sign-in|account|probe|quota)|antigravity\.(?:probe|quota))$/.test(path)
  )
}

function cliAllowed(file: string, method: string, path: string | undefined) {
  if (path && terminal.get(file) === path) return true
  if (controlPath(method, path)) return true
  if (file === 'sessions/harness-commit.ts') return method === 'start' && path === 'claude.commit-suggestion'
  // Nur Status und Version. Der Startdienst und die Kontobindung reichen bereits gewählte Wege weiter.
  if (path === 'claude.sessions' && method === 'run') return true
  return cliAdapter(file, method, path)
}

function cliAdapter(file: string, method: string, path: string | undefined) {
  if (!path) {
    if (file === 'adapters/claude-account/index.ts') return true
    if (file === 'adapters/claude-cli/index.ts') return method === 'run'
    // Die unteren Enden der Implementierungen für native Sessions und Einzelturns.
    return method === 'start' && ['adapters/turn-stream.ts', 'adapters/claude-native/request.ts'].includes(file)
  }
  return preparedAdapter(file, method, path)
}

function preparedAdapter(file: string, method: string, path: string) {
  if (method !== 'prepare') return false
  return (
    (file === 'adapters/codex/process.ts' && path === 'codex.chat') ||
    (file === 'adapters/codex/agent-turns.ts' && path === 'codex.turn')
  )
}

function nativeAllowed(file: string, method: string, node: ts.Node) {
  if (method === 'review') {
    // Die Vorprüfung darf feststellen, ob der Port die isolierte Prüfung unterstützt.
    const check = ts.isPrefixUnaryExpression(node.parent) && node.parent.operator === ts.SyntaxKind.ExclamationToken
    return check || file === 'sessions/harness-review.ts'
  }
  return file === 'sessions/harness-runtime.ts'
}

const ports = ['CliCalls', 'NativeAgentProvider', 'OllamaApi']

function namedPort(typed: Map<string, string>, name: string | undefined) {
  if (!name) return
  if (typed.has(name)) return typed.get(name)
  if (['calls', 'cliCalls', 'claudeCalls'].includes(name)) return 'CliCalls'
  if (['native', 'backend'].includes(name)) return 'NativeAgentProvider'
}

function assertedPort(typed: Map<string, string>, node: ts.Node) {
  while (ts.isParenthesizedExpression(node) || ts.isNonNullExpression(node)) node = node.expression
  if (ts.isAsExpression(node) || ts.isTypeAssertionExpression(node) || ts.isSatisfiesExpression(node))
    return typed.get(node.getText())
}

function bindAlias(typed: Map<string, string>, node: ts.Node) {
  if (!ts.isBindingElement(node) || !ts.isIdentifier(node.name) || !node.propertyName) return
  const port = namedPort(typed, member(node)?.name)
  if (port) typed.set(node.name.text, port)
}

/** Die Auswahl eines Kontos ändert den Port nicht. Auch der Rückfall aufs erste Konto läuft darüber. */
function ownerPort(typed: Map<string, string>, owner: ts.Node): string | undefined {
  const assertion = assertedPort(typed, owner)
  if (assertion) return assertion
  const value = unwrap(owner)
  if (ts.isIdentifier(value) || ts.isObjectBindingPattern(value)) return namedPort(typed, value.getText())
  if (ts.isBinaryExpression(value) || ts.isConditionalExpression(value)) return choicePort(typed, value)
  if (ts.isCallExpression(value)) return accountPort(typed, value)
  return namedPort(typed, member(value)?.name)
}

function accountPort(typed: Map<string, string>, value: ts.CallExpression) {
  const method = member(unwrap(value.expression))
  if (method?.name === 'providerFor') return 'NativeAgentProvider'
  if (method?.name === 'forAccount' && ownerPort(typed, method.owner) === 'CliCalls') return 'CliCalls'
}

function choicePort(
  typed: Map<string, string>,
  value: ts.BinaryExpression | ts.ConditionalExpression
): string | undefined {
  if (ts.isConditionalExpression(value)) return ownerPort(typed, value.whenTrue) ?? ownerPort(typed, value.whenFalse)
  if ([ts.SyntaxKind.QuestionQuestionToken, ts.SyntaxKind.BarBarToken].includes(value.operatorToken.kind))
    return ownerPort(typed, value.left) ?? ownerPort(typed, value.right)
}

function bindReceiver(typed: Map<string, string>, node: ts.Node) {
  bindAlias(typed, node)
  if (!ts.isVariableDeclaration(node) || !node.initializer || !ts.isIdentifier(node.name)) return
  const port = ownerPort(typed, node.initializer)
  if (port && !typed.has(node.name.text)) typed.set(node.name.text, port)
}

function declaredValue(node: ts.Node) {
  return (
    ts.isParameter(node) ||
    ts.isPropertySignature(node) ||
    ts.isVariableDeclaration(node) ||
    ts.isPropertyDeclaration(node)
  )
}

/** Lokale Typnamen, Parameter und Felder, auch hinter Pick, einer Umbenennung oder einem Alias. */
function receivers(source: ts.SourceFile) {
  const aliases = new Map(ports.map((name) => [name, name]))
  const typed = new Map<string, string>()
  function portOf(type: ts.TypeNode | undefined) {
    return type
      ?.getText()
      .match(/\w+/g)
      ?.map((word) => aliases.get(word))
      .find(Boolean)
  }
  function bindType(node: ts.Node) {
    if (ts.isImportSpecifier(node) && node.propertyName && ports.includes(node.propertyName.text))
      aliases.set(node.name.text, node.propertyName.text)
    if (ts.isTypeAliasDeclaration(node)) {
      const port = portOf(node.type)
      if (port) aliases.set(node.name.text, port)
    }
  }
  function bindValue(node: ts.Node) {
    if (ts.isAsExpression(node) || ts.isTypeAssertionExpression(node) || ts.isSatisfiesExpression(node)) {
      const port = portOf(node.type)
      if (port) typed.set(node.getText(), port)
    }
    if (declaredValue(node)) {
      const port = portOf(node.type)
      if (port) typed.set(node.name.getText(), port)
    }
  }
  function visit(node: ts.Node) {
    bindType(node)
    bindValue(node)
    ts.forEachChild(node, visit)
  }
  visit(source)
  return typed
}

// Die Anmeldeauswahl im IPC ist auf genau diese drei Methoden des nativen Ports beschränkt.
function loginKey(type: ts.TypeNode): boolean {
  if (ts.isUnionTypeNode(type)) return type.types.every(loginKey)
  return (
    ts.isLiteralTypeNode(type) &&
    ts.isStringLiteral(type.literal) &&
    ['signIn', 'signOut', 'cancelSignIn'].includes(type.literal.text)
  )
}

function loginSelection(node: ts.Node) {
  if (!ts.isElementAccessExpression(node) || !ts.isIdentifier(node.argumentExpression)) return false
  const key = node.argumentExpression.text
  const owner = ts.findAncestor(node, ts.isFunctionLike)
  return owner?.parameters.some(
    (parameter) => parameter.name.getText() === key && parameter.type && loginKey(parameter.type)
  )
}

function turnAccess(file: string, owner: ts.Node) {
  // Die gleichnamige Startsperre der App verwendet userData und startet kein Modell.
  if (file === 'app/app-entry.ts' && owner.getText() === 'parts') return
  return file === 'ports/harness-turn.ts' ? undefined : 'AgentTurns.startTurn'
}

function access(file: string, typed: Map<string, string>, node: ts.Node) {
  const part = member(node)
  if (!part) return
  const { owner, name } = part
  if (name === 'startTurn') return turnAccess(file, owner)
  const port = ownerPort(typed, owner)
  if (name === undefined) {
    if (port === 'NativeAgentProvider' && loginSelection(node)) return
    return port && port + '[…]'
  }
  if (name === 'chat') return chatAccess(file, port, node)
  if (!['start', 'review', 'prepare', 'run'].includes(name)) return
  return launch(file, port, node, name)
}

function chatAccess(file: string, port: string | undefined, node: ts.Node) {
  if (port !== 'OllamaApi' && !invoked(node)) return
  if (!['adapters/ollama/run.ts', 'adapters/ollama/agent-turns.ts'].includes(file)) return 'OllamaApi.chat'
}

function invoked(node: ts.Node) {
  return ts.isCallExpression(node.parent) && node.parent.expression === node ? node.parent : undefined
}

const modelRoute =
  /^(?:claude\.(?:commit-suggestion|chat|sealed-review|turn|autopilot|background|background-answer)|codex\.(?:turn|chat)|antigravity\.turn)$/

function safePreparation(file: string, node: ts.Node) {
  if (!ts.isBindingElement(node) || !ts.isIdentifier(node.name)) return false
  const local = node.name
  const parameter = node.parent.parent
  if (!ts.isParameter(parameter)) return false
  function unsafe(use: ts.Node): boolean {
    if (use !== local && ts.isIdentifier(use) && use.text === local.text)
      return !cliAllowed(file, 'prepare', pathOf(use))
    return !!ts.forEachChild(use, unsafeChild)
  }
  function unsafeChild(use: ts.Node) {
    return unsafe(use) || undefined
  }
  return !unsafe(parameter.parent)
}

function launch(file: string, port: string | undefined, node: ts.Node, name: string) {
  const path = pathOf(node)
  if (port === 'CliCalls' || modelRoute.test(path ?? '')) {
    if (name === 'prepare' && safePreparation(file, node)) return
    if (name !== 'review' && !cliAllowed(file, name, path)) return 'CliCalls.' + name
  }
  if (port === 'NativeAgentProvider') return nativeLaunch(file, node, name)
}

function nativeLaunch(file: string, node: ts.Node, name: string) {
  // NativeAgentProvider.start hat genau eine Eingabe. Ein Workflow ruft dagegen NativePrompts.start mit vier Argumenten.
  const native = (invoked(node)?.arguments.length ?? 1) === 1
  if (native && (name === 'review' || name === 'start') && !nativeAllowed(file, name, node))
    return 'NativeAgentProvider.' + name
}

export function bypasses(file: string, text: string) {
  if (!file.startsWith(main)) return []
  const cli =
    /(?:claude|codex|antigravity)\.|runClaudePrint|runPrint|spawn|execFile/.test(text) ||
    (file.startsWith('src/main/app/') && text.includes('adapters'))
  if (
    !cli &&
    !/adapters|CliCalls|NativeAgentProvider|OllamaApi|providerFor|startTurn|\b(?:native|backend|chat|calls|claudeCalls|cliCalls)\b/.test(
      text
    )
  )
    return []
  const relative = file.slice(main.length)
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true)
  const typed = receivers(source)
  const found = cli ? cliBypasses(source) : []
  function visit(node: ts.Node) {
    bindReceiver(typed, node)
    const target = imported(node)
    const issue =
      target && ts.isStringLiteralLike(target) ? adapter(relative, target.text) : access(relative, typed, node)
    if (issue) found.push(file + ':' + (source.getLineAndCharacterOfPosition(node.getStart()).line + 1) + ' → ' + issue)
    ts.forEachChild(node, visit)
  }
  visit(source)
  return found
}
