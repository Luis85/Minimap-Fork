import ts from 'typescript'
import { parse } from 'vue/compiler-sfc'

type Template = NonNullable<ReturnType<typeof parse>['descriptor']['template']>
type Child = NonNullable<Template['ast']>['children'][number]
type Element = Extract<Child, { type: 1 }>
const named = /(?:Menu|Popover|Tooltip|Tip|Hint|Notices?|Toast|PreviewCard|HoverCard|Excerpt)\.vue$/i
const role = /^(menu|listbox|dialog|tooltip)$/
const layers = new Set(['useOverlay', 'usePopupMenu', 'useButtonMenu'])
const wrappers = new Set(['ModalDialog', 'NativePopover', 'SearchDialog', 'ContextMenu'])
const delegates = new Set([
  ...wrappers,
  'MovePaneDialog',
  'SandboxRemoveDialog',
  'TemplatePicker',
  'LinkTicketDialog',
  'DocumentHistory',
  'DocumentComparison',
  'LinkQuestionDialog'
])

function possible(expression: ts.Expression): boolean {
  if (ts.isParenthesizedExpression(expression)) return possible(expression.expression)
  if (ts.isConditionalExpression(expression)) return possible(expression.whenTrue) || possible(expression.whenFalse)
  if (ts.isBinaryExpression(expression) && expression.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken)
    return possible(expression.right)
  if (ts.isCallExpression(expression))
    return ['shownReferences', 'shownRequest', 'shownNativePaths'].includes(expression.expression.getText())
  return ts.isObjectLiteralExpression(expression)
}

/** Nur der Rückgabewert des Lesers zählt, nicht ein Objekt in einer inneren Funktion. */
function reports(node: ts.Node): boolean {
  if (ts.isReturnStatement(node)) return !!node.expression && possible(node.expression)
  return !ts.isFunctionLike(node) && !!ts.forEachChild(node, (child) => reports(child) || undefined)
}

export function reportsSurface(call: ts.CallExpression) {
  if (
    call.expression.getText() !== 'useShownSurface' ||
    !ts.isExpressionStatement(call.parent) ||
    !ts.isSourceFile(call.parent.parent)
  )
    return false
  const read = call.arguments[0]
  if (!read || !(ts.isArrowFunction(read) || ts.isFunctionExpression(read))) return false
  return ts.isBlock(read.body) ? reports(read.body) : possible(read.body)
}

function inlineStatus(value: string) {
  const expression = ts.createSourceFile('role.ts', value, ts.ScriptTarget.Latest, true).statements[0]
  if (!expression || !ts.isExpressionStatement(expression) || !ts.isConditionalExpression(expression.expression))
    return false
  const { whenTrue, whenFalse } = expression.expression
  return [whenTrue, whenFalse].every((branch) =>
    ["'alert'", "'status'", "'group'", 'undefined'].includes(branch.getText())
  )
}

function roleOf(node: Element) {
  for (const prop of node.props) {
    if (prop.type === 6 && prop.name === 'role' && role.test(prop.value?.content ?? '')) return prop.value?.content
    if (prop.type !== 7 || prop.arg?.loc.source !== 'role') continue
    const value = prop.exp?.loc.source ?? 'role'
    if (inlineStatus(value)) continue
    return 'role=' + value
  }
}

const fixed = /\bposition['"]?\s*:\s*['"]?fixed\b/i

function surface(node: Element, fixedStyle: boolean) {
  const tag = node.tag.toLowerCase()
  if (tag === 'dialog') return 'dialog'
  if (tag === 'aside' && (fixedStyle || node.props.some((prop) => fixed.test(prop.loc.source)))) return 'aside'
  if (tag === 'teleport') {
    const children = node.children.filter((child) => child.type !== 3)
    if (!children.length || children.some((child) => child.type !== 1 || !delegates.has(child.tag))) return 'Teleport'
  }
  return roleOf(node)
}

/** Eine Meldung schützt eine Fläche samt Inhalt. Geschwister außerhalb brauchen eine eigene Meldung. */
export function unreported(path: string, text: string) {
  if (!named.test(path) && !/<(?:aside|dialog|teleport)\b|\brole\b/i.test(text)) return []
  const { descriptor, errors } = parse(text, { filename: path })
  if (errors.length) throw new Error(`${path}: ${String(errors[0])}`)
  const setup = ts.createSourceFile('probe.ts', descriptor.scriptSetup?.content ?? '', ts.ScriptTarget.Latest, true)
  let count = 0
  function countLayer(node: ts.Node) {
    if (ts.isFunctionLike(node)) return
    if (ts.isCallExpression(node) && (layers.has(node.expression.getText()) || reportsSurface(node))) count++
    ts.forEachChild(node, countLayer)
  }
  countLayer(setup)
  const fixedStyle = descriptor.styles.some((style) => fixed.test(style.content))
  const findings: string[] = []
  let delegated = false
  function visit(node: Child) {
    if (node.type !== 1) return
    if (wrappers.has(node.tag)) {
      delegated = true
      return
    }
    const issue = surface(node, fixedStyle)
    if (issue === 'Teleport') {
      const before = findings.length
      node.children.forEach(visit)
      if (before === findings.length) findings.push(issue)
    } else if (issue) findings.push(issue)
    else node.children.forEach(visit)
  }
  descriptor.template?.ast?.children.forEach(visit)
  if (named.test(path) && !delegated && findings.every((issue) => issue.startsWith('role='))) findings.push('Name')
  return findings.slice(count).map((kind) => `${path} (${kind})`)
}
