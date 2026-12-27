/** agent-harness/18, Zielarchitektur A6, A8 und E72. Geprüft werden beide Seiten der Ports:
 * die Adapterimporte und der Zugriff auf die laufenden Methoden (auch als Funktionswert).
 * Ein Import nur für Typen, Login, Konten, Modelle oder Befehlsvorschau startet noch kein Modell. */
import { posix } from 'node:path'
import ts from 'typescript'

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
    ? posix.join(posix.dirname(file), specifier)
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
  if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) return node.argument.literal
  if (ts.isCallExpression(node) && ['import', 'require'].includes(node.expression.getText())) return node.arguments[0]
}

function member(node: ts.Node) {
  if (ts.isPropertyAccessExpression(node)) return { name: node.name.text, owner: node.expression.getText() }
  if (ts.isElementAccessExpression(node) && ts.isStringLiteralLike(node.argumentExpression))
    return { name: node.argumentExpression.text, owner: node.expression.getText() }
  if (ts.isBindingElement(node) && ts.isObjectBindingPattern(node.parent)) {
    const source = node.parent.parent
    const name = node.propertyName ?? node.name
    if (ts.isIdentifier(name) || ts.isStringLiteral(name))
      return { name: name.text, owner: ts.isVariableDeclaration(source) ? (source.initializer?.getText() ?? '') : '' }
  }
}

function pathOf(node: ts.Node) {
  const call = node.parent
  if (!ts.isCallExpression(call) || call.expression !== node) return
  const path = call.arguments[0]
  return path && ts.isStringLiteralLike(path) ? path.text : undefined
}

function cliAllowed(file: string, method: string, path: string | undefined) {
  if (path && terminal.get(file) === path) return true
  if (path === 'claude.sign-in' && method === 'prepare') return true
  if (file === 'sessions/harness-commit.ts') return method === 'start' && path === 'claude.commit-suggestion'
  // Nur Status und Version. Der Startdienst und die Kontobindung reichen bereits gewählte Wege weiter.
  if (path === 'claude.sessions' && method === 'run') return true
  if (file === 'adapters/claude-account/index.ts' && !path) return true
  if (file === 'adapters/claude-cli/index.ts' && method === 'run' && !path) return true
  // Die unteren Enden der Implementierungen für native Sessions und Einzelturns.
  if (method === 'start' && !path)
    return ['adapters/turn-stream.ts', 'adapters/claude-native/request.ts'].includes(file)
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
  function visit(node: ts.Node) {
    if (ts.isImportSpecifier(node) && node.propertyName && ports.includes(node.propertyName.text))
      aliases.set(node.name.text, node.propertyName.text)
    if (ts.isTypeAliasDeclaration(node)) {
      const port = portOf(node.type)
      if (port) aliases.set(node.name.text, port)
    }
    if (
      ts.isParameter(node) ||
      ts.isPropertySignature(node) ||
      ts.isVariableDeclaration(node) ||
      ts.isPropertyDeclaration(node)
    ) {
      const port = portOf(node.type)
      if (port) typed.set(node.name.getText(), port)
    }
    ts.forEachChild(node, visit)
  }
  visit(source)
  return typed
}

function access(file: string, typed: Map<string, string>, node: ts.Node) {
  const part = member(node)
  if (!part) return
  const { owner, name } = part
  if (name === 'startTurn') {
    // Die gleichnamige Startsperre der App verwendet userData und startet kein Modell.
    if (file === 'app/app-entry.ts' && owner === 'parts') return
    return file === 'ports/harness-turn.ts' ? undefined : 'AgentTurns.startTurn'
  }
  const port = typed.get(owner.split('.').at(-1) ?? '')
  if (name === 'chat' && (port === 'OllamaApi' || invoked(node))) {
    if (!['adapters/ollama/run.ts', 'adapters/ollama/agent-turns.ts'].includes(file)) return 'OllamaApi.chat'
  }
  if (!['start', 'review', 'prepare', 'run'].includes(name)) return
  return launch(file, port, node, owner, name)
}

function invoked(node: ts.Node) {
  return ts.isCallExpression(node.parent) && node.parent.expression === node ? node.parent : undefined
}

function launch(file: string, port: string | undefined, node: ts.Node, owner: string, name: string) {
  const path = pathOf(node)
  const cli = /\b(?:claudeCalls|calls|cliCalls)$/.test(owner) || port === 'CliCalls'
  if (cli && name !== 'review' && !cliAllowed(file, name, path)) return 'CliCalls.' + name
  // NativeAgentProvider.start hat genau eine Eingabe. Ein Workflow ruft dagegen NativePrompts.start mit vier Argumenten.
  const native =
    port === 'NativeAgentProvider' ||
    (/(?:\.|^)(?:native|backend)$/.test(owner) && (invoked(node)?.arguments.length ?? 1) === 1)
  if (native && (name === 'review' || name === 'start') && !nativeAllowed(file, name, node))
    return 'NativeAgentProvider.' + name
}

export function bypasses(file: string, text: string) {
  if (
    !file.startsWith(main) ||
    !/adapters|CliCalls|NativeAgentProvider|OllamaApi|startTurn|\b(?:native|backend|chat|calls|claudeCalls|cliCalls)\b/.test(
      text
    )
  )
    return []
  const relative = file.slice(main.length)
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true)
  const typed = receivers(source)
  const found: string[] = []
  function visit(node: ts.Node) {
    const target = imported(node)
    const issue =
      target && ts.isStringLiteralLike(target) ? adapter(relative, target.text) : access(relative, typed, node)
    if (issue) found.push(file + ':' + (source.getLineAndCharacterOfPosition(node.getStart()).line + 1) + ' → ' + issue)
    ts.forEachChild(node, visit)
  }
  visit(source)
  return found
}
