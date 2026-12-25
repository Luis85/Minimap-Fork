// Kein Gesicht ruft einen Handler am Tor vorbei (agenten-zugriff/50, Plan A3): Fenster, CLI, MCP und später HTTP
// erreichen eine Operation nur über das Tor (`src/main/agent-api/gate.ts`). Die Regel nennt keine Gesichter, sondern
// die wenigen Stellen, die einen Wert aus einer Handler-Datei holen dürfen. Jede andere Datei unter `src/` ist ein
// Fund, auch ein Gesicht, das es heute noch nicht gibt.
//
// Handler-Dateien:
// - Kern: `src/main/agent-api/handlers.ts` und jede Datei in einem Unterordner von `src/main/agent-api/`. Was sich
//   Handler mit anderen teilen, liegt darum direkt in `src/main/agent-api/`.
// - Kern-Erweiterung: jede Datei unter `src/main/ipc/plugins/<id>/`, die einen Typ der Handler nennt
//   (`HANDLER_TYPES`), außer dem Haupt-Teil `index.ts` selbst.
//
// Einen Wert daraus holen dürfen:
// - die Handler-Dateien des Kerns untereinander,
// - `src/main/agent-api/index.ts`, nur als `export { … } from`; ein Import von dort zählt nach seiner Herkunft,
// - `src/main/app/agent-api-parts.ts`, nur `agentApiHandlers` und nur unter `handlers` von `createAgentApiGate`,
// - der Haupt-Teil einer Kern-Erweiterung aus ihrem eigenen Ordner, nur unter `operations` und `operationsOn` von
//   `defineMainPlugin`. Eine Route derselben Datei, die den Handler ruft, ist ein Fund, eine Zwischenvariable auch.
//
// Typen zählen nicht. `* as`, `export *` und `import()` gelten als alle Namen des Moduls.
//
// Grenzen: Die Regel sieht Importe, keine hereingereichten Funktionen. Eine Route, die denselben Dienst wie ein Handler
// direkt ruft, ist kein Fund. In einer Kern-Erweiterung bleibt ein Handler unerkannt, dessen Datei keinen der Typen
// nennt oder der im Haupt-Teil selbst steht.
import { posix } from 'node:path'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'
import { sources } from './quellen'

const API = 'src/main/agent-api/'
const API_INDEX = `${API}index.ts`
const REGISTER = `${API}handlers.ts`
const GATE_ASSEMBLY = 'src/main/app/agent-api-parts.ts'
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
const EXCEPTIONS: readonly Exception[] = [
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

/** Wo eine Datei Handler verwenden darf: unter diesen Feldern des Arguments von `call`. */
interface Place {
  readonly call: string
  readonly fields: readonly string[]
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

function isHandlerFile(file: string, text: string): boolean {
  if (isKernelHandler(file)) return true
  if (!extensionOf(file) || isMainPart(file) || !HANDLER_TYPES.test(text)) return false
  return nodesIn(parse(file, text), ts.isIdentifier).some((node) => HANDLER_TYPES.test(node.text))
}

function importedNames(statement: ts.ImportDeclaration, specifier: string): Import[] {
  const clause = statement.importClause
  if (!clause || clause.isTypeOnly) return []
  const usesOf = (local: ts.Identifier) =>
    nodesIn(statement.parent, ts.isIdentifier).filter((node) => node.text === local.text && node !== local)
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

const isDynamicImport = (node: ts.Node): node is ts.CallExpression =>
  ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword

/** Alle Werte, die `source` aus anderen Modulen holt: `import`, `export … from` und `import()`. */
function importsOf(source: ts.SourceFile): Import[] {
  const stated = source.statements.flatMap((statement) => {
    if (!ts.isImportDeclaration(statement) && !ts.isExportDeclaration(statement)) return []
    const from = statement.moduleSpecifier
    if (!from || !ts.isStringLiteral(from)) return []
    return ts.isImportDeclaration(statement)
      ? importedNames(statement, from.text)
      : forwardedNames(statement, from.text)
  })
  const dynamic = nodesIn(source, isDynamicImport).flatMap((call) => {
    const [from] = call.arguments
    return from && ts.isStringLiteralLike(from) ? [{ name: '*', specifier: from.text, uses: () => [call] }] : []
  })
  return [...stated, ...dynamic]
}

/** Die Datei hinter einem relativen Import oder einem mit `@src/`; ein Paket ergibt `undefined`. */
function targetOf(files: Files, file: string, specifier: string): string | undefined {
  const path = specifier.startsWith('.')
    ? posix.join(posix.dirname(file), specifier)
    : specifier.replace(/^@src\//, 'src/')
  const base = path.replace(/\/$/, '').replace(/\.[jt]s$/, '')
  return [`${base}.ts`, `${base}/index.ts`].find((candidate) => files.has(candidate))
}

/** Wo `file` Handler aus `origin` verwenden darf; ohne Eintrag nirgends. */
function placeFor(file: string, name: string, origin: string): Place | undefined {
  if (file === GATE_ASSEMBLY && name === 'agentApiHandlers') return { call: 'createAgentApiGate', fields: ['handlers'] }
  if (isMainPart(file) && extensionOf(file) === extensionOf(origin))
    return { call: 'defineMainPlugin', fields: ['operations', 'operationsOn'] }
  return undefined
}

function isIn(node: ts.Node, { call, fields }: Place): boolean {
  if (ts.isSourceFile(node)) return false
  const named = (ts.isPropertyAssignment(node) || ts.isMethodDeclaration(node)) && ts.isIdentifier(node.name)
  if (named && fields.includes(node.name.getText()) && isArgumentOf(node.parent, call)) return true
  return isIn(node.parent, { call, fields })
}

const isArgumentOf = ({ parent }: ts.Node, call: string) =>
  ts.isCallExpression(parent) && ts.isIdentifier(parent.expression) && parent.expression.text === call

/**
 * Ob ein Text ein Modul aus `targets` nennen kann: Er enthält den letzten Teil eines Imports dorthin vor einem
 * Anführungszeichen. Nur solche Dateien zu zerlegen spart über ganz `src/` viele Sekunden.
 */
function mayImport(targets: ReadonlySet<string>): (text: string) => boolean {
  const ends = [...targets].map((file) => {
    const folder = posix.basename(posix.dirname(file))
    return file.endsWith('/index.ts') ? `${folder}|(?:${folder}|\\.)/index` : posix.basename(file, '.ts')
  })
  const end = new RegExp(`(?:['"\`][./]+|(?:${[...new Set(ends)].join('|')})(?:\\.[jt]s)?/?)['"\`]`)
  return (text) => end.test(text)
}

/** Je Verstoß `<Datei> → <Name> aus '<Import>' (Handler: <Herkunft>)`, bei falscher Verwendung dazu die Zeile. */
function handlerImports(files: Files, exceptions = EXCEPTIONS): string[] {
  const handlers = new Set([...files].filter(([file, text]) => isHandlerFile(file, text)).map(([file]) => file))
  const mayReach = mayImport(new Set([...handlers, API_INDEX]))
  const forwarded = importsOf(parse(API_INDEX, files.get(API_INDEX) ?? '')).flatMap(({ exportedAs, specifier }) => {
    const origin = targetOf(files, API_INDEX, specifier)
    return exportedAs && origin && handlers.has(origin) ? [{ exportedAs, origin }] : []
  })
  const excepted = new Set(exceptions.flatMap(({ allowed }) => allowed))

  const originOf = (file: string, { name, specifier }: Import) => {
    const target = targetOf(files, file, specifier)
    if (target !== API_INDEX) return target && handlers.has(target) ? target : undefined
    return forwarded.find(({ exportedAs }) => name === '*' || name === exportedAs)?.origin
  }

  return [...files].flatMap(([file, text]) => {
    if (isKernelHandler(file) || !mayReach(text)) return []
    const source = parse(file, text)
    return importsOf(source).flatMap((each) => {
      const origin = originOf(file, each)
      if (!origin || excepted.has(`${file} → ${each.name}`)) return []
      if (file === API_INDEX && each.exportedAs) return []
      const found = `${file} → ${each.name} aus '${each.specifier}' (Handler: ${origin})`
      const place = placeFor(file, each.name, origin)
      if (!place) return [found]
      const outside = each.uses().find((use) => !isIn(use, place))
      if (!outside) return []
      const line = source.getLineAndCharacterOfPosition(outside.getStart()).line + 1
      return [`${found}, Zeile ${line}: nur unter ${place.fields.join(', ')} von ${place.call} erlaubt`]
    })
  })
}

const INTERACTIONS = 'src/main/ipc/plugins/interactions/'

/** Ein kleiner Baum mit beiden Orten der Handler; die Proben stehen als weitere Dateien darin oder ersetzen eine. */
const TREE: Readonly<Record<string, string>> = {
  [API_INDEX]:
    "export { agentApiHandlers, type AgentApiHandlerParts } from './handlers'\nexport { tokensFromEnvironment } from './callers'",
  [REGISTER]: "import { viewHandlers } from './view/handlers'\nexport const agentApiHandlers = () => viewHandlers()",
  [`${API}callers.ts`]: 'export const tokensFromEnvironment = () => ({})',
  [`${API}view/handlers.ts`]: 'export const viewHandlers = () => ({})',
  [`${INTERACTIONS}operations.ts`]:
    "import type { OperationHandlers } from '../../../agent-api'\nexport const interactionHandlers = (): OperationHandlers => ({})\nexport const interactionsOn = {}",
  [`${INTERACTIONS}parts.ts`]: '// Kein `OperationHandler`, nur im Kommentar.\nexport const parts = {}'
}
const check = (file: string, text: string, exceptions = EXCEPTIONS) =>
  handlerImports(new Map(Object.entries({ ...TREE, [file]: text })), exceptions)

const ROUTE = 'src/main/ipc/routes/probe.ts'
const CLI = 'src/main/app/minimap-cli.ts'
const DOOR = `${API}door.ts`
const ADAPTER = 'src/main/adapters/agent-api-stdio/probe.ts'
const MAIN_PART = `${INTERACTIONS}index.ts`
const VIEW = `${API}view/handlers.ts`
const OPERATIONS = `${INTERACTIONS}operations.ts`

describe('Kein Gesicht ruft einen Handler am Tor vorbei (agenten-zugriff/50)', () => {
  const src = new Map(sources.filter(({ file }) => !file.endsWith('.css')).map(({ file, text }) => [file, text]))

  it('keine Datei unter src/ holt einen Handler außerhalb des Zusammenbaus', () => {
    expect(handlerImports(src)).toEqual([])
  })

  it('findet beide Orte der Handler noch, sonst prüft die Regel nichts', () => {
    for (const file of [REGISTER, VIEW, OPERATIONS]) expect(isHandlerFile(file, src.get(file) ?? ''), file).toBe(true)
    for (const file of [API_INDEX, GATE_ASSEMBLY, MAIN_PART]) expect(src.has(file), file).toBe(true)
    const probes = new Map(src)
      .set(ROUTE, "import { agentApiHandlers } from '../../agent-api'")
      .set('src/main/app/probe.ts', "import { interactionHandlers } from '../ipc/plugins/interactions/operations'")
    expect(handlerImports(probes)).toEqual(
      expect.arrayContaining([
        `${ROUTE} → agentApiHandlers aus '../../agent-api' (Handler: ${REGISTER})`,
        `src/main/app/probe.ts → interactionHandlers aus '../ipc/plugins/interactions/operations' (Handler: ${OPERATIONS})`
      ])
    )
  })

  it.each([
    ['eine Route', ROUTE, 'import { viewHandlers }', '../../agent-api/view/handlers', 'viewHandlers', VIEW],
    ['die CLI über den Einstieg', CLI, 'import { agentApiHandlers }', '../agent-api', 'agentApiHandlers', REGISTER],
    ['ein umbenannter', CLI, 'import { agentApiHandlers as h }', '@src/main/agent-api', 'agentApiHandlers', REGISTER],
    ['ein Standardimport', ROUTE, 'import handlers', '../../agent-api/view/handlers', 'default', VIEW],
    ['alle Namen des Einstiegs', CLI, 'import * as api', '../agent-api/index', '*', REGISTER],
    ['die Tür über den Einstieg', DOOR, 'import { agentApiHandlers }', '.', 'agentApiHandlers', REGISTER],
    ['die Tür', DOOR, 'import { viewHandlers }', './view/handlers', 'viewHandlers', VIEW],
    ['ein Typ neben einem Wert', DOOR, 'import { type A, viewHandlers }', './view/handlers.ts', 'viewHandlers', VIEW],
    ['ein Sammelmodul mit Namen', ROUTE, 'export { viewHandlers as x }', `@src/${VIEW.slice(4)}`, 'viewHandlers', VIEW],
    ['ein Sammelmodul mit allen', ROUTE, 'export *', '../../agent-api/view/handlers', '*', VIEW],
    ['ein Sammelmodul als Objekt', ROUTE, 'export * as all', '../../agent-api/view/handlers', '*', VIEW],
    ['der Einstieg mit allen Namen', API_INDEX, 'export *', './handlers', '*', REGISTER],
    [
      'eine Route mit dem einer Erweiterung',
      ROUTE,
      'import { interactionHandlers }',
      '../plugins/interactions/operations',
      'interactionHandlers',
      OPERATIONS
    ],
    [
      'eine andere Erweiterung',
      'src/main/ipc/plugins/inbox/index.ts',
      'import { interactionHandlers }',
      '../interactions/operations',
      'interactionHandlers',
      OPERATIONS
    ],
    [
      'eine andere Datei derselben Erweiterung',
      `${INTERACTIONS}export.ts`,
      'import { interactionHandlers }',
      './operations',
      'interactionHandlers',
      OPERATIONS
    ]
  ])('meldet %s mit Datei und Import', (_, file, statement, specifier, name, origin) => {
    expect(check(file, `${statement} from '${specifier}'`)).toEqual([
      `${file} → ${name} aus '${specifier}' (Handler: ${origin})`
    ])
  })

  it('meldet import(), auch im Skript einer Komponente', () => {
    const load = (path: string) => `const load = async () => (await import('${path}')).viewHandlers`
    expect(check(ADAPTER, load('../../agent-api/view/handlers'))).toEqual([
      `${ADAPTER} → * aus '../../agent-api/view/handlers' (Handler: ${VIEW})`
    ])
    const component = `<template><p /></template>\n<script setup lang="ts">\n${load('@src/main/agent-api/view/handlers')}\n</script>`
    expect(check('src/renderer/src/components/Probe.vue', component)).toEqual([
      `src/renderer/src/components/Probe.vue → * aus '@src/main/agent-api/view/handlers' (Handler: ${VIEW})`
    ])
  })

  it.each([
    ['die Tokens über den Einstieg', CLI, "import { tokensFromEnvironment } from '../agent-api'"],
    ['ein Typ-Import', ROUTE, "import type { ViewHandlerParts } from '../../agent-api/view/handlers'"],
    ['ein einzelner Typ', ROUTE, "import { type ViewHandlerParts } from '../../agent-api/view/handlers'"],
    ['ein weitergereichter Typ', ROUTE, "export type { ViewHandlerParts } from '../../agent-api/view/handlers'"],
    ['ein Handler des Kerns beim anderen', `${API}show/handlers.ts`, "import { scope } from '../view/handlers'"],
    ['eine Datei ohne Handler', ROUTE, "import { parts } from '../plugins/interactions/parts'"]
  ])('lässt %s durch', (_, file, text) => {
    expect(check(file, text)).toEqual([])
  })

  it('erlaubt dem Zusammenbau die Handler nur am Tor', () => {
    const own = "import { agentApiHandlers, createAgentApiGate } from '../agent-api'\n"
    expect(check(GATE_ASSEMBLY, `${own}createAgentApiGate({ handlers: agentApiHandlers({}) })`)).toEqual([])
    const wrong = `${GATE_ASSEMBLY} → agentApiHandlers aus '../agent-api' (Handler: ${REGISTER}), Zeile 2: nur unter handlers von createAgentApiGate erlaubt`
    for (const use of ['export const handlers = agentApiHandlers({})', 'route({ handlers: agentApiHandlers({}) })'])
      expect(check(GATE_ASSEMBLY, own + use), use).toEqual([wrong])
    expect(check(GATE_ASSEMBLY, "import { viewHandlers } from '../agent-api/view/handlers'")).toHaveLength(1)
  })

  it('erlaubt dem Haupt-Teil einer Erweiterung die Handler nur unter operations und operationsOn', () => {
    const own = "import { interactionHandlers, interactionsOn } from './operations'\n"
    const part = (fields: string) => `${own}export const main = defineMainPlugin(data, { ${fields} })`
    const operations = 'operations: ({ provided }) => interactionHandlers(provided), operationsOn: interactionsOn'
    expect(check(MAIN_PART, part(operations))).toEqual([])
    expect(check(MAIN_PART, part('operations(own) { return interactionHandlers(own) }'))).toEqual([])
    const wrong = `${MAIN_PART} → interactionHandlers aus './operations' (Handler: ${OPERATIONS}), Zeile 2: nur unter operations, operationsOn von defineMainPlugin erlaubt`
    for (const text of [
      part(`${operations}, routes: ({ provided }) => ({ run: interactionHandlers(provided).run })`),
      `${own}const made = interactionHandlers`,
      `${own}export { interactionHandlers }`,
      `${own}route({ operations: interactionHandlers })`
    ])
      expect(check(MAIN_PART, text), text).toEqual([wrong])
  })

  it('hält die Ausnahmen aus A3 fest; eine neue braucht zuerst eine Entscheidung im Plan', () => {
    expect(EXCEPTIONS.map(({ id }) => id)).toEqual([
      'serve',
      'autopilot',
      'stop',
      'token',
      'Rückfrage zur Stufe',
      '/pair',
      '/health',
      'Handyseite von Remote Control'
    ])
    expect(EXCEPTIONS.flatMap(({ allowed }) => allowed)).toEqual([])
  })

  it('eine Ausnahme gilt nur für den genannten Namen in der genannten Datei', () => {
    const exceptions = [{ id: 'probe', basis: 'Probe', allowed: [`${ROUTE} → viewHandlers`] }]
    const text = "import { viewHandlers, other } from '@src/main/agent-api/view/handlers'"
    expect(check(ROUTE, text, exceptions)).toEqual([
      `${ROUTE} → other aus '@src/main/agent-api/view/handlers' (Handler: ${VIEW})`
    ])
    expect(check(CLI, text, exceptions)).toHaveLength(2)
  })
})
