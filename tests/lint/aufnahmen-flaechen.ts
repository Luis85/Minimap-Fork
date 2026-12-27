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

const constants = new Map<ts.SyntaxKind, boolean>([
  [ts.SyntaxKind.TrueKeyword, true],
  [ts.SyntaxKind.ObjectLiteralExpression, true],
  [ts.SyntaxKind.FalseKeyword, false],
  [ts.SyntaxKind.NullKeyword, false]
])
const surfaces = new Set(['shownReferences', 'shownActivity', 'shownRequest', 'shownNativePaths'])

function literalTruth(node: ts.Expression): boolean | undefined {
  if (ts.isIdentifier(node) && node.text === 'undefined') return false
  if (ts.isNumericLiteral(node)) return !!Number(node.text)
  if (ts.isStringLiteral(node)) return !!node.text
  return constants.get(node.kind)
}

/** Unbekannte Bedingungen können beide Zweige erreichen. Literale dagegen entscheiden schon beim Lesen. */
function truth(node: ts.Expression): boolean | undefined {
  if (ts.isParenthesizedExpression(node) || ts.isAsExpression(node)) return truth(node.expression)
  if (!ts.isPrefixUnaryExpression(node) || node.operator !== ts.SyntaxKind.ExclamationToken) return literalTruth(node)
  const inner = truth(node.operand)
  return inner === undefined ? undefined : !inner
}

function possibleBranch({ condition, whenTrue, whenFalse }: ts.ConditionalExpression): boolean {
  const known = truth(condition)
  if (known === undefined) return possible(whenTrue) || possible(whenFalse)
  return possible(known ? whenTrue : whenFalse)
}

function possible(expression: ts.Expression): boolean {
  if (ts.isParenthesizedExpression(expression)) return possible(expression.expression)
  if (ts.isConditionalExpression(expression)) return possibleBranch(expression)
  if (ts.isBinaryExpression(expression) && expression.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken)
    return truth(expression.left) !== false && possible(expression.right)
  if (ts.isCallExpression(expression)) return surfaces.has(expression.expression.getText())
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

function roleFrom(prop: Element['props'][number]): string | undefined {
  if (prop.type === 6) {
    const value = prop.name === 'role' ? prop.value?.content : undefined
    return value && role.test(value) ? value : undefined
  }
  if (prop.arg?.loc.source !== 'role') return undefined
  const value = prop.exp?.loc.source ?? 'role'
  return inlineStatus(value) ? undefined : 'role=' + value
}

const roleOf = (node: Element) => node.props.map(roleFrom).find((found) => found !== undefined)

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

const prefixes = new Map([
  ['class', '.'],
  ['id', '#']
])

/** Feste Namen: Klassen einzeln, eine Kennung als Ganzes. */
const staticNames = (attribute: string, value = '') => (attribute === 'class' ? value.split(/\s+/) : [value])

function namesOf(prop: Element['props'][number]): string[] {
  const attribute = prop.type === 6 ? prop.name : prop.name === 'bind' ? prop.arg?.loc.source : undefined
  const prefix = prefixes.get(attribute ?? '')
  if (!prefix) return []
  const names =
    prop.type === 6 ? staticNames(prop.name, prop.value?.content) : (prop.exp?.loc.source.split(/[^\w-]+/) ?? [])
  return names.map((name) => prefix + name)
}

const matches = (node: Element, selectors: ReadonlySet<string>) =>
  selectors.has(node.tag) || node.props.flatMap(namesOf).some((name) => selectors.has(name))

function fixedElement(node: Element, styles: Set<string>, script: boolean) {
  // Native Popover prüft das Fenster unabhängig vom Namen vor jeder Antwort.
  if (node.props.some((prop) => prop.type === 6 && prop.name === 'popover')) return false
  return matches(node, styles) || node.props.some((prop) => (script ? mayBeFixed(prop) : fixed.test(prop.loc.source)))
}

/** Ein Teleport, der allein Hüllen mit eigener Meldung enthält, ist keine eigene Fläche. */
function isOwnTeleport(node: Element) {
  const children = node.children.filter((child) => child.type !== 3)
  return !children.length || children.some((child) => child.type !== 1 || !delegates.has(child.tag))
}

function surface(node: Element, local: boolean, styles: Set<string>, script: boolean) {
  const tag = node.tag.toLowerCase()
  if (tag === 'dialog') return 'dialog'
  if (tag === 'aside' && (local || node.props.some(mayBeFixed))) return 'aside'
  if (tag === 'teleport' && isOwnTeleport(node)) return 'Teleport'
  return roleOf(node) ?? (fixedElement(node, styles, script) ? 'fixed' : undefined)
}

function alwaysClosed(call: ts.CallExpression) {
  const open = call.arguments[1]
  if (!open || !(ts.isArrowFunction(open) || ts.isFunctionExpression(open))) return false
  if (!ts.isBlock(open.body)) return truth(open.body) === false
  const first = open.body.statements[0]
  return first && ts.isReturnStatement(first) && (!first.expression || truth(first.expression) === false)
}

function countOwner(node: ts.CallExpression): number {
  const options = node.arguments[1]
  if (!options || !ts.isObjectLiteralExpression(options)) return 0
  const owner = options.properties.find((prop) => prop.name?.getText() === 'owner')
  return owner && ts.isPropertyAssignment(owner) ? countLayer(owner.initializer) : 0
}

function countCall(node: ts.CallExpression): number {
  const called = node.expression.getText()
  if (called === 'useOverlay' && alwaysClosed(node)) return 0
  if (layers.has(called) || reportsSurface(node)) return 1
  return called === 'useWindowKey' ? countOwner(node) : 0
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

/** Die Flächen der Vorlage in ihrer Folge; `delegated`: Eine Hülle mit eigener Meldung steht darin. */
function surfacesIn(children: readonly Child[], kindOf: (node: Element) => string | undefined) {
  const findings: string[] = []
  let delegated = false
  function visitTeleport(node: Element) {
    const before = findings.length
    node.children.forEach(visit)
    if (before === findings.length) findings.push('Teleport')
    else if (findings[before] === 'fixed') findings[before] = 'Teleport'
  }
  function visit(node: Child) {
    if (node.type !== 1) return
    if (wrappers.has(node.tag)) {
      delegated = true
      return
    }
    const issue = kindOf(node)
    if (issue === 'Teleport') visitTeleport(node)
    else if (issue) findings.push(issue)
    else node.children.forEach(visit)
  }
  children.forEach(visit)
  return { findings, delegated }
}

const mayHaveSurface = (path: string, text: string) =>
  fixed.test(text) || named.test(path) || /<(?:aside|dialog|teleport)\b|\brole\b/i.test(text)

function parsed(path: string, text: string) {
  const { descriptor, errors } = parse(text, { filename: path })
  if (errors.length) throw new Error(`${path}: ${String(errors[0])}`)
  const setup = ts.createSourceFile('probe.ts', descriptor.scriptSetup?.content ?? '', ts.ScriptTarget.Latest, true)
  return { styles: descriptor.styles, children: descriptor.template?.ast?.children ?? [], setup }
}

/** Eine Meldung schützt eine Fläche samt Inhalt. Geschwister außerhalb brauchen eine eigene Meldung. */
export function unreported(path: string, text: string, shared: readonly string[] = []) {
  const common = shared.filter((selector) => text.includes(selector.replace(/^[.#]/, '')))
  if (!common.length && !mayHaveSurface(path, text)) return []
  const { styles: blocks, children, setup } = parsed(path, text)
  const count = setup.statements.reduce((sum, statement) => sum + countLayer(statement), 0)
  const local = blocks.flatMap((style) => fixedSelectors(style.content))
  const styles = selectorNames(setup, [...local, ...common])
  const script = fixed.test(setup.text)
  const { findings, delegated } = surfacesIn(children, (node) => surface(node, local.length > 0, styles, script))
  if (named.test(path) && !delegated && findings.every((issue) => issue.startsWith('role='))) findings.push('Name')
  return findings.slice(count).map((kind) => `${path} (${kind})`)
}
