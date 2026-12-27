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

/** Unbekannte Bedingungen können beide Zweige erreichen. Literale dagegen entscheiden schon beim Lesen. */
function truth(node: ts.Expression): boolean | undefined {
  if (ts.isParenthesizedExpression(node) || ts.isAsExpression(node)) return truth(node.expression)
  if (ts.isPrefixUnaryExpression(node) && node.operator === ts.SyntaxKind.ExclamationToken) {
    const inner = truth(node.operand)
    return inner === undefined ? undefined : !inner
  }
  if (node.kind === ts.SyntaxKind.TrueKeyword || ts.isObjectLiteralExpression(node)) return true
  if (node.kind === ts.SyntaxKind.FalseKeyword || node.kind === ts.SyntaxKind.NullKeyword) return false
  if (ts.isIdentifier(node) && node.text === 'undefined') return false
  if (ts.isNumericLiteral(node)) return !!Number(node.text)
  if (ts.isStringLiteral(node)) return !!node.text
}

function possible(expression: ts.Expression): boolean {
  if (ts.isParenthesizedExpression(expression)) return possible(expression.expression)
  if (ts.isConditionalExpression(expression)) {
    const condition = truth(expression.condition)
    if (condition !== undefined) return possible(condition ? expression.whenTrue : expression.whenFalse)
    return possible(expression.whenTrue) || possible(expression.whenFalse)
  }
  if (ts.isBinaryExpression(expression) && expression.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken)
    return truth(expression.left) !== false && possible(expression.right)
  if (ts.isCallExpression(expression))
    return ['shownReferences', 'shownActivity', 'shownRequest', 'shownNativePaths'].includes(
      expression.expression.getText()
    )
  return ts.isObjectLiteralExpression(expression)
}

type Flow = 'surface' | 'empty' | 'next'

/** Eine mögliche Meldung genügt. Nach einem sicheren Ende zählt kein weiteres return. */
function branch(node: ts.IfStatement): Flow {
  const condition = truth(node.expression)
  const yes = condition === false ? 'empty' : flow(node.thenStatement)
  const no = condition === true ? 'empty' : node.elseStatement ? flow(node.elseStatement) : 'next'
  if (yes === 'surface' || no === 'surface') return 'surface'
  return yes === 'next' || no === 'next' ? 'next' : 'empty'
}

function flow(node: ts.Statement): Flow {
  if (ts.isReturnStatement(node)) return node.expression && possible(node.expression) ? 'surface' : 'empty'
  if (ts.isThrowStatement(node)) return 'empty'
  if (ts.isIfStatement(node)) return branch(node)
  if (ts.isBlock(node)) {
    for (const statement of node.statements) {
      const result = flow(statement)
      if (result !== 'next') return result
    }
  }
  return 'next'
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
  return ts.isBlock(read.body) ? flow(read.body) === 'surface' : possible(read.body)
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

/** Gebundene Stile können aus dem Script oder von außen kommen. Unbekannt bedeutet prüfpflichtig. */
function mayBeFixed(prop: Element['props'][number]) {
  if (prop.type === 7 && prop.name === 'bind' && (!prop.arg || prop.arg.loc.source === 'style')) return true
  return fixed.test(prop.loc.source)
}

/** Der letzte Teil eines Selektors bezeichnet das Element selbst. Bei Kombinationen genügt
 * schon eine passende Klasse, Kennung oder Elementart, damit die Fläche geprüft wird. */
export function fixedSelectors(css: string): string[] {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '')
  if (!fixed.test(clean)) return []
  const selectors: string[] = []
  for (const [, list, rules] of clean.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!list || !rules || !fixed.test(rules)) continue
    for (const selector of list.split(',')) {
      const target = selector
        .trim()
        .split(/[\s>+~]+/)
        .at(-1)
      const key = target?.match(/[.#][\w-]+|^[\w-]+/)?.[0]
      if (!key) throw new Error('Unbekannter Selektor für eine feste Fläche: ' + selector)
      selectors.push(key)
    }
  }
  return selectors
}

function selectorNames(setup: ts.SourceFile, selectors: string[]) {
  const names = new Set(selectors)
  const declarations = setup.statements
    .filter(ts.isVariableStatement)
    .flatMap((statement) => statement.declarationList.declarations)
  for (const item of declarations) {
    if (!item.initializer || !ts.isStringLiteralLike(item.initializer)) continue
    for (const name of item.initializer.text.split(/\s+/)) {
      if (names.has('.' + name)) names.add('.' + item.name.getText())
      if (names.has('#' + name)) names.add('#' + item.name.getText())
    }
  }
  return names
}

function matches(node: Element, selectors: ReadonlySet<string>) {
  if (selectors.has(node.tag)) return true
  return node.props.some((prop) => {
    if (prop.type === 6 && prop.name === 'id') return selectors.has('#' + prop.value?.content)
    if (prop.type === 6 && prop.name === 'class')
      return prop.value?.content.split(/\s+/).some((name) => selectors.has('.' + name))
    if (prop.type !== 7 || prop.name !== 'bind') return false
    const attribute = prop.arg?.loc.source
    if (attribute !== 'class' && attribute !== 'id') return false
    const prefix = attribute === 'class' ? '.' : '#'
    return prop.exp?.loc.source.split(/[^\w-]+/).some((name) => selectors.has(prefix + name))
  })
}

function fixedElement(node: Element, styles: Set<string>, script: boolean) {
  // Native Popover prüft das Fenster unabhängig vom Namen vor jeder Antwort.
  if (node.props.some((prop) => prop.type === 6 && prop.name === 'popover')) return false
  return matches(node, styles) || node.props.some((prop) => (script ? mayBeFixed(prop) : fixed.test(prop.loc.source)))
}

function surface(node: Element, local: boolean, styles: Set<string>, script: boolean) {
  const tag = node.tag.toLowerCase()
  if (tag === 'dialog') return 'dialog'
  if (tag === 'aside' && (local || node.props.some(mayBeFixed))) return 'aside'
  if (tag === 'teleport') {
    const children = node.children.filter((child) => child.type !== 3)
    if (!children.length || children.some((child) => child.type !== 1 || !delegates.has(child.tag))) return 'Teleport'
  }
  return roleOf(node) ?? (fixedElement(node, styles, script) ? 'fixed' : undefined)
}

function alwaysClosed(call: ts.CallExpression) {
  const open = call.arguments[1]
  if (!open || !(ts.isArrowFunction(open) || ts.isFunctionExpression(open))) return false
  if (!ts.isBlock(open.body)) return truth(open.body) === false
  const first = open.body.statements[0]
  return first && ts.isReturnStatement(first) && (!first.expression || truth(first.expression) === false)
}

function countCall(node: ts.CallExpression): number {
  if (node.expression.getText() === 'useOverlay' && alwaysClosed(node)) return 0
  if (layers.has(node.expression.getText()) || reportsSurface(node)) return 1
  if (node.expression.getText() !== 'useWindowKey') return 0
  const options = node.arguments[1]
  if (!options || !ts.isObjectLiteralExpression(options)) return 0
  const owner = options.properties.find((prop) => prop.name?.getText() === 'owner')
  return owner && ts.isPropertyAssignment(owner) ? countLayer(owner.initializer) : 0
}

/** Nur unmittelbar im Setup ausgewertete Ausdrücke zählen. Auch das owner-Feld von useWindowKey
 * wird sofort ausgewertet, anders als Zweige einer Bedingung oder der Inhalt eines Rückrufs. */
function countLayer(node: ts.Node): number {
  if (ts.isCallExpression(node)) return countCall(node)
  if (ts.isExpressionStatement(node)) return countLayer(node.expression)
  if (ts.isVariableStatement(node))
    return node.declarationList.declarations.reduce(
      (sum, item) => sum + (item.initializer ? countLayer(item.initializer) : 0),
      0
    )
  return 0
}

/** Eine Meldung schützt eine Fläche samt Inhalt. Geschwister außerhalb brauchen eine eigene Meldung. */
export function unreported(path: string, text: string, shared: readonly string[] = []) {
  const common = shared.filter((selector) => text.includes(selector.replace(/^[.#]/, '')))
  if (!common.length && !fixed.test(text) && !named.test(path) && !/<(?:aside|dialog|teleport)\b|\brole\b/i.test(text))
    return []
  const { descriptor, errors } = parse(text, { filename: path })
  if (errors.length) throw new Error(`${path}: ${String(errors[0])}`)
  const setup = ts.createSourceFile('probe.ts', descriptor.scriptSetup?.content ?? '', ts.ScriptTarget.Latest, true)
  const count = setup.statements.reduce((sum, statement) => sum + countLayer(statement), 0)
  const local = descriptor.styles.flatMap((style) => fixedSelectors(style.content))
  const styles = selectorNames(setup, [...local, ...common])
  const script = fixed.test(setup.text)
  const findings: string[] = []
  let delegated = false
  function visit(node: Child) {
    if (node.type !== 1) return
    if (wrappers.has(node.tag)) {
      delegated = true
      return
    }
    const issue = surface(node, local.length > 0, styles, script)
    if (issue === 'Teleport') {
      const before = findings.length
      node.children.forEach(visit)
      if (before === findings.length) findings.push(issue)
      else if (findings[before] === 'fixed') findings[before] = issue
    } else if (issue) findings.push(issue)
    else node.children.forEach(visit)
  }
  descriptor.template?.ast?.children.forEach(visit)
  if (named.test(path) && !delegated && findings.every((issue) => issue.startsWith('role='))) findings.push('Name')
  return findings.slice(count).map((kind) => `${path} (${kind})`)
}
