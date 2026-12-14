// Zwei Regeln für die E2E-Suite (technik/205, docs/e2e-teststrategie.md), in eslint.config.js als
// lokales Plugin `e2e`. Beide hängen an Kommentaren, die `no-restricted-syntax` nicht sieht.
// - `named-selectors` (nur tests/e2e/jobs/**): `find`/`findAll` mit CSS-Klasse, ID oder XPath nur mit
//   dem Kommentar `// ohne Namen: <warum>` direkt darüber. Text-Selektoren (`button=Speichern`),
//   bloße Elemente und Attribute bleiben erlaubt, `byRole` immer. Ein Selektor aus einer Variablen
//   ist nicht zu prüfen und bleibt unbemerkt.
// - `fixme-with-ticket` (tests/e2e/**): `test.fixme` und `test.describe.fixme` nur mit einer
//   Ticketnummer `<bereich>/<NN>` im Kommentar direkt darüber.

const ticketNumber = /\b[a-z][a-z0-9-]*\/\d+\b/
const unnamedReason = /ohne Namen:\s*\S/
/** Wie `selector()` in tests/e2e/support/harness.mjs einen Text-Selektor erkennt: `tag.klasse[attr]*=Text`. */
const textSelector = /^([a-zA-Z0-9-]*)((?:[.#][\w-]+)*)((?:\[[^\]]+\])*)(\*?)=/
/** @typedef {Parameters<NonNullable<import('eslint').Rule.RuleListener['CallExpression']>>[0]} CallNode */

const xpath = /^(?:\(?\/\/|\.\/)/
const classOrId = /[.#][A-Za-z_\\-]/

/**
 * Der Text der Kommentare direkt über `line`: der zusammenhängende Block, der in der Zeile davor endet.
 * @param {import('eslint').SourceCode} sourceCode
 * @param {number} line
 */
function commentAbove(sourceCode, line) {
  const block = []
  let end = line - 1
  for (const comment of [...sourceCode.getAllComments()].reverse()) {
    const last = comment.loc?.end.line ?? 0
    if (last > end) continue
    if (last < end) break
    block.unshift(comment.value)
    end = (comment.loc?.start.line ?? 0) - 1
  }
  return block.join('\n')
}

/**
 * Ob ein Selektor eine CSS-Klasse, eine ID oder XPath nennt. Im Text eines Text-Selektors zählt nur
 * der Teil vor `=`; in CSS zählen Werte in eckigen Klammern nicht.
 * @param {string} text
 */
function needsName(text) {
  if (xpath.test(text)) return true
  const match = textSelector.exec(text)
  const css = match ? `${match[1]}${match[2]}` : text.replace(/\[[^\]]*\]/g, '')
  return classOrId.test(css)
}

/**
 * Der Text des ersten Arguments, wenn er feststeht; in einem Vorlagen-Text steht `x` für jeden Platzhalter.
 * @param {CallNode['arguments'][number] | undefined} node
 */
function literalText(node) {
  if (node?.type === 'Literal' && typeof node.value === 'string') return node.value
  if (node?.type === 'TemplateLiteral') return node.quasis.map((quasi) => quasi.value.cooked ?? '').join('x')
  return undefined
}

/**
 * Das erste Argument eines Aufrufs von `find` oder `findAll`, sonst `undefined`.
 * @param {CallNode} node
 */
export function selectorArgument(node) {
  if (node.callee.type !== 'Identifier' || !['find', 'findAll'].includes(node.callee.name)) return undefined
  const [first] = node.arguments
  return first?.type === 'SpreadElement' ? undefined : first
}

/** @type {import('eslint').Rule.RuleModule} */
const namedSelectors = {
  meta: {
    type: 'problem',
    messages: {
      unnamed:
        'Eine Journey findet Elemente mit byRole(rolle, name) oder sichtbarem Text. CSS-Klassen, IDs und XPath nur mit dem Kommentar „// ohne Namen: <warum>“ in der Zeile darüber (docs/e2e-teststrategie.md).'
    },
    schema: []
  },
  create(context) {
    return {
      CallExpression(node) {
        const selector = selectorArgument(node)
        if (!selector?.loc || !needsName(literalText(selector) ?? '')) return
        if (unnamedReason.test(commentAbove(context.sourceCode, selector.loc.start.line))) return
        context.report({ node: selector, messageId: 'unnamed' })
      }
    }
  }
}

/**
 * Ob `callee` `test.fixme` oder `test.describe.fixme` ist.
 * @param {CallNode['callee']} callee
 */
function isFixme(callee) {
  if (callee.type !== 'MemberExpression' || callee.property.type !== 'Identifier') return false
  if (callee.property.name !== 'fixme') return false
  const owner = callee.object
  if (owner.type === 'Identifier') return owner.name === 'test'
  return (
    owner.type === 'MemberExpression' &&
    owner.object.type === 'Identifier' &&
    owner.object.name === 'test' &&
    owner.property.type === 'Identifier' &&
    owner.property.name === 'describe'
  )
}

/** @type {import('eslint').Rule.RuleModule} */
const fixmeWithTicket = {
  meta: {
    type: 'problem',
    messages: {
      missing:
        'test.fixme nur mit Ticketnummer (<bereich>/<NN>, etwa technik/205) im Kommentar direkt darüber: Das Ticket repariert den Fall (docs/e2e-teststrategie.md).'
    },
    schema: []
  },
  create(context) {
    return {
      CallExpression(node) {
        if (!isFixme(node.callee) || !node.loc) return
        if (ticketNumber.test(commentAbove(context.sourceCode, node.loc.start.line))) return
        context.report({ node, messageId: 'missing' })
      }
    }
  }
}

/** Das Plugin `e2e` für eslint.config.js. */
export const e2ePlugin = {
  meta: { name: 'minimap-e2e' },
  rules: { 'named-selectors': namedSelectors, 'fixme-with-ticket': fixmeWithTicket }
}
