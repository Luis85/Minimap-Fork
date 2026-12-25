// Proben und Lauf der Regel „Kein Gesicht ruft einen Handler am Tor vorbei“ (agenten-zugriff/50, Plan A3). Was sie
// prüft, ihre Ausnahmen und ihre Grenzen stehen in `./handler-importe.ts`.
import { describe, expect, it } from 'vitest'
import {
  ALL_ROUTES,
  API,
  API_INDEX,
  CONTRIBUTED,
  EXCEPTIONS,
  GATE,
  GATE_ASSEMBLY,
  handlerImports,
  isHandlerFile,
  operationParts,
  PLUGIN_LIST,
  REGISTER
} from './handler-importe'
import { sources } from './quellen'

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
/** Wie `check`, mit einer weiteren Datei im Baum. */
const checkWith = (more: Readonly<Record<string, string>>, file: string, text: string) =>
  handlerImports(new Map(Object.entries({ ...TREE, ...more, [file]: text })))

const ROUTE = 'src/main/ipc/routes/probe.ts'
const CLI = 'src/main/app/minimap-cli.ts'
const DOOR = `${API}door.ts`
const ADAPTER = 'src/main/adapters/agent-api-stdio/probe.ts'
const MAIN_PART = `${INTERACTIONS}index.ts`
const VIEW = `${API}view/handlers.ts`
const OPERATIONS = `${INTERACTIONS}operations.ts`

describe('Kein Gesicht ruft einen Handler am Tor vorbei (agenten-zugriff/50)', { timeout: 30_000 }, () => {
  const src = new Map(sources.filter(({ file }) => !file.endsWith('.css')).map(({ file, text }) => [file, text]))

  it('keine Datei unter src/ holt einen Handler außerhalb des Zusammenbaus', () => {
    expect(handlerImports(src)).toEqual([])
  })

  it('findet beide Orte der Handler noch, sonst prüft die Regel nichts', () => {
    for (const file of [REGISTER, VIEW, OPERATIONS]) expect(isHandlerFile(file, src.get(file) ?? ''), file).toBe(true)
    for (const file of [API_INDEX, GATE_ASSEMBLY, ALL_ROUTES]) expect(src.has(file), file).toBe(true)
    expect(operationParts(MAIN_PART, src.get(MAIN_PART) ?? '')).toEqual(['interactionsMain'])
    expect(src.get(PLUGIN_LIST)).toContain('export function mainPlugins(')
    for (const file of [GATE, CONTRIBUTED]) expect(src.get(file), file).toContain('handlerFor(')
    const probes = new Map(src)
      .set(ROUTE, "import { agentApiHandlers } from '../../agent-api'")
      .set('src/main/app/probe.ts', "import { interactionHandlers } from '../ipc/plugins/interactions/operations'")
      .set('src/main/ipc/routes/probe-2.ts', "import { interactionsMain } from '../plugins/interactions'")
    expect(handlerImports(probes)).toEqual(
      expect.arrayContaining([
        `${ROUTE} → agentApiHandlers aus '../../agent-api' (Handler: ${REGISTER})`,
        `src/main/app/probe.ts → interactionHandlers aus '../ipc/plugins/interactions/operations' (Handler: ${OPERATIONS})`,
        `src/main/ipc/routes/probe-2.ts → interactionsMain aus '../plugins/interactions' (Handler: ${MAIN_PART})`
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
      part('operations: ({ provided }) => (leak = interactionHandlers(provided))'),
      part('operations(own) { const made = interactionHandlers(own); return made }'),
      `${own}const made = interactionHandlers`,
      `${own}export { interactionHandlers }`,
      `${own}route({ operations: interactionHandlers })`
    ])
      expect(check(MAIN_PART, text), text).toEqual([wrong])
  })

  it('eine Eigenschaft gleichen Namens und ein Typ sind keine Verwendung', () => {
    const own = "import { interactionsOn } from './operations'\n"
    const other = 'const a = parts.interactionsOn, b = { interactionsOn: 1 }\ntype On = typeof interactionsOn'
    expect(check(MAIN_PART, own + other)).toEqual([])
    expect(check(MAIN_PART, `${own}const a = { interactionsOn }`)).toHaveLength(1)
  })

  it('erkennt einen Handler an seiner Form, auch flach im Kern, mit umbenanntem Typ und außerhalb beider Orte', () => {
    const made = "export const made = { 'demo.look': { scope: async () => ({}), run() {} } }"
    for (const [file, text] of [
      [`${API}board-handlers.ts`, made],
      [`${API}board-handlers.ts`, 'export const made = needsHolder({ scope, open: async () => ({}) })'],
      [`${INTERACTIONS}made.ts`, `import type { H } from './types'\n${made}`],
      ['src/main/tickets/operations.ts', made],
      ['src/main/tickets/operations.ts', 'export const made: OperationHandlers = all()']
    ] as const) {
      const specifier = `@${file.slice(0, -3)}`
      expect(checkWith({ [file]: text }, ROUTE, `import { made } from '${specifier}'`), text).toEqual([
        `${ROUTE} → made aus '${specifier}' (Handler: ${file})`
      ])
    }
    // Das Tor nennt die Typen und ruft Handler, legt aber keinen an.
    const gate = 'export const createAgentApiGate = (handler: OperationHandler) => handler.run({ scope: 1 })'
    expect(checkWith({ [GATE]: gate }, ROUTE, "import { createAgentApiGate } from '@src/main/agent-api/gate'")).toEqual(
      []
    )
  })

  it('einen Haupt-Teil mit operations holt nur mainPlugins, und die nur switchMainPlugins', () => {
    const part = (fields: string) => ({
      [MAIN_PART]: `export const interactionsMain = defineMainPlugin(data, { ${fields} })\nexport const other = 1`,
      [PLUGIN_LIST]: 'export function mainPlugins() {}'
    })
    const operations = part('operations: () => ({})')
    const load = "import { interactionsMain } from '../plugins/interactions'\ninteractionsMain.operations?.(own)"
    const found = `${ROUTE} → interactionsMain aus '../plugins/interactions' (Handler: ${MAIN_PART})`
    expect(checkWith(operations, ROUTE, load)).toEqual([found])
    expect(checkWith(part('routes: () => ({})'), ROUTE, load)).toEqual([])
    // Auch ein Wert daneben: Die Regel verfolgt nicht, ob er den Haupt-Teil unter einem zweiten Namen trägt.
    expect(checkWith(operations, ROUTE, "import { other } from '../plugins/interactions'")).toHaveLength(1)

    const list = "import { interactionsMain } from './interactions'\n"
    const inList =
      'export function mainPlugins() { const plugins = { interactions: interactionsMain }; return plugins }'
    expect(checkWith(operations, PLUGIN_LIST, list + inList)).toEqual([])
    expect(checkWith(operations, PLUGIN_LIST, `${list}export const leak = interactionsMain`)).toEqual([
      `${PLUGIN_LIST} → interactionsMain aus './interactions' (Handler: ${MAIN_PART}), Zeile 2: nur in mainPlugins erlaubt`
    ])

    const all = "import { mainPlugins } from '../plugins'\n"
    const typed = 'type Git = Parameters<typeof mainPlugins>[1]\n'
    expect(checkWith(operations, ALL_ROUTES, `${all}${typed}switchMainPlugins(mainPlugins(traces), router)`)).toEqual(
      []
    )
    expect(checkWith(operations, ALL_ROUTES, `${all}const plugins = mainPlugins(traces)`)).toEqual([
      `${ALL_ROUTES} → mainPlugins aus '../plugins' (Handler: ${PLUGIN_LIST}), Zeile 2: nur als Argument von switchMainPlugins erlaubt`
    ])
    expect(checkWith(operations, ROUTE, all)).toHaveLength(1)
  })

  it('nach handlerFor fragt nur das Tor', () => {
    const found = `${ROUTE} → handlerFor, Zeile 1: nur das Tor fragt danach`
    for (const text of [
      "operations.handlerFor('a')?.run()",
      'const { handlerFor } = operations',
      "operations['handlerFor']"
    ])
      expect(check(ROUTE, text), text).toEqual([found])
    expect(check(GATE, 'contributed?.handlerFor(id)')).toEqual([])
    expect(check(ROUTE, '// handlerFor gehört dem Tor')).toEqual([])
  })

  it.each([
    ["require('../../agent-api/view/handlers')", '../../agent-api/view/handlers'],
    ["import h = require('../../agent-api/view/handlers')", '../../agent-api/view/handlers'],
    ["import * as h from '@src/main/../main/agent-api/view/handlers'", '@src/main/../main/agent-api/view/handlers'],
    ["import * as h from '/src/main/agent-api/view/handlers.ts?x'", '/src/main/agent-api/view/handlers.ts?x']
  ])('meldet auch %s', (text, specifier) => {
    expect(check(ROUTE, text)).toEqual([`${ROUTE} → * aus '${specifier}' (Handler: ${VIEW})`])
  })

  const PART =
    "import { defineMainPlugin } from '../define'\nexport const main = defineMainPlugin(data, { operations })"

  it.each([
    ['einen zweiten Namen', 'probe', 'export { main as probe }'],
    ['eine zweite Konstante', 'probe', 'export const probe = main'],
    ['seine Operationen', 'probe', 'export const probe = main.operations'],
    ['den Standard-Export', 'default', 'export default main'],
    ['zerlegte Teile', 'operations', 'export const { operations } = main']
  ])('ein Haupt-Teil kommt auch nicht über %s heraus', (_, name, line) => {
    const found = `${ROUTE} → ${name} aus '../plugins/interactions' (Handler: ${MAIN_PART})`
    const load = name === 'default' ? 'import x' : `import { ${name} as x }`
    const more = { [MAIN_PART]: `${PART}\n${line}` }
    expect(checkWith(more, ROUTE, `${load} from '../plugins/interactions'`)).toContain(found)
    expect(checkWith(more, ROUTE, `import type { X } from '../plugins/interactions'`)).not.toContain(found)
  })

  it.each([
    ['ein namenloser Standard-Export', 'export default defineMainPlugin(data, { operations })'],
    ['der Schlüssel in Anführungszeichen', "export default defineMainPlugin(data, { 'operations': own })"],
    ['die Hülle um das Argument', 'export default defineMainPlugin(data, ({ operations: own } satisfies Part))'],
    ['ein Handler ohne operations', 'export const made = { scope, run() {} }']
  ])('als Haupt-Teil mit Handlern zählt %s', (_, text) => {
    expect(checkWith({ [MAIN_PART]: text }, ROUTE, "import * as x from '../plugins/interactions'")).toEqual([
      `${ROUTE} → * aus '../plugins/interactions' (Handler: ${MAIN_PART})`
    ])
  })

  it('der eigene Haupt-Teil und mainPlugins sind in ihrer Datei nur ein Export', () => {
    const own = (line: string) => check(MAIN_PART, `${PART}\n${line}`)
    for (const line of ['export { main as probe }', 'export default main', 'export type Main = typeof main'])
      expect(own(line), line).toEqual([])
    for (const line of ['main.operations?.(own)', 'export const probe = main', 'const { operations: o } = main'])
      expect(own(line), line).toEqual([`${MAIN_PART} → main, Zeile 3: hier nur als Export erlaubt`])
    const list = 'export function mainPlugins() {}\n'
    expect(check(PLUGIN_LIST, `${list}export type Ports = ReturnType<typeof mainPlugins>`)).toEqual([])
    expect(check(PLUGIN_LIST, `${list}export const probe = mainPlugins()`)).toEqual([
      `${PLUGIN_LIST} → mainPlugins, Zeile 2: hier nur als Export erlaubt`
    ])
  })

  it('der Einstieg reicht nur Handler des Kerns weiter', () => {
    const forward = "export { interactionHandlers } from '../ipc/plugins/interactions/operations'"
    expect(check(API_INDEX, forward)).toHaveLength(1)
    expect(checkWith({ [MAIN_PART]: PART }, API_INDEX, "export { main } from '../ipc/plugins/interactions'")).toEqual([
      `${API_INDEX} → main aus '../ipc/plugins/interactions' (Handler: ${MAIN_PART})`
    ])
    expect(check(API_INDEX, "export { agentApiHandlers } from './handlers'")).toEqual([])
  })

  it('aus der Liste der Haupt-Teile holt niemand sonst einen Wert, gleich unter welchem Namen', () => {
    const more = { [PLUGIN_LIST]: 'export function mainPlugins() {}\nexport { mainPlugins as probe }' }
    for (const file of [ROUTE, ALL_ROUTES])
      expect(checkWith(more, file, "import { probe } from '../plugins'\nswitchMainPlugins(probe())")).toEqual([
        `${file} → probe aus '../plugins' (Handler: ${PLUGIN_LIST})`
      ])
    expect(checkWith(more, ROUTE, "import type { PluginPorts } from '../plugins'")).toEqual([])
  })

  it('in mainPlugins geht ein Haupt-Teil nur in die Liste, auch über eine Variable', () => {
    const own =
      "import { inPluginOrder } from '../../../shared/plugins/parts-by-id'\nimport { main } from './interactions'\n"
    const list = (body: string) =>
      checkWith({ [MAIN_PART]: PART }, PLUGIN_LIST, `${own}export function mainPlugins(git) { ${body} }`)
    const plugins = 'const plugins = { git, interactions: main } as const satisfies Parts;'
    for (const body of [
      `${plugins} return inPluginOrder(order, plugins)`,
      `${plugins} const all = { ...plugins }; return git ? all : { a: made(git), b: main }`
    ])
      expect(list(body), body).toEqual([])
    for (const body of [
      'leak = main; return {}',
      `${plugins} leak = plugins; return plugins`,
      `${plugins} leak(plugins); return plugins`,
      `${plugins} for (const each of plugins) leak.push(each)`,
      `${plugins} return plugins.interactions.operations`,
      'const { operations } = main; return operations',
      'return leak(main)',
      'return { get: () => main.operations?.(own) }',
      'function inPluginOrder(a) { leak = a } return inPluginOrder(main)'
    ])
      expect(list(body), body).toEqual([
        `${PLUGIN_LIST} → main aus './interactions' (Handler: ${MAIN_PART}), Zeile 3: nur in mainPlugins erlaubt`
      ])
  })

  it.each([
    ['eine Schleife', '() => { for (const each of handlers()) leak.push(each) }'],
    ['eine Vorgabe', '(own, made = handlers) => { leak = made }'],
    ['eine zerlegte Vorgabe', '({ made = handlers }) => { leak = made }'],
    ['eine Funktion im Rumpf', '() => { function made() { return handlers() } leak = made }'],
    ['eine Klasse', '() => { class Leak { static made = handlers } }'],
    ['ein Argument', '() => leak(handlers())'],
    ['ein Rückruf', '() => leak(() => handlers())'],
    ['ein direkter Aufruf', "() => ({ x: handlers()['a.b'].run() })"]
  ])('unter operations ist %s ein Fund', (_, value) => {
    const text = `import { handlers } from './operations'\ndefineMainPlugin(data, { operations: ${value} })`
    expect(check(MAIN_PART, text)).toEqual([
      `${MAIN_PART} → handlers aus './operations' (Handler: ${OPERATIONS}), Zeile 2: nur unter operations, operationsOn von defineMainPlugin erlaubt`
    ])
  })

  it.each([
    'data, { operations: handlers } satisfies Part',
    'data, ({ operations: handlers } as Part)',
    "data, { 'operations': handlers, ['operationsOn']: handlers }",
    'data, <Part>{ operations: () => handlers()! }',
    'data, { operations: (own) => (own ? { ...handlers(own) } : none) }',
    'data, { operations(own) { if (own) { return handlers(own) } return none } }'
  ])('erlaubt defineMainPlugin(%s)', (given) => {
    const own = "import { defineMainPlugin } from '../define'\nimport { handlers } from './operations'\n"
    expect(check(MAIN_PART, `${own}export const main = defineMainPlugin(${given})`)).toEqual([])
    expect(check(MAIN_PART, `${own}export const main = other(${given})`)).not.toEqual([])
  })

  it('erlaubt einen Import, der selbst operations heißt', () => {
    const own = "import { operations } from './operations'\n"
    expect(check(MAIN_PART, `${own}export const main = defineMainPlugin(data, { operations })`)).toEqual([])
    expect(check(MAIN_PART, `${own}export const main = other({ operations })`)).toHaveLength(1)
  })

  it('die Funktionen am Ziel zählen nur aus ihrem Modul', () => {
    const gate = 'createAgentApiGate({ handlers: agentApiHandlers({}) })'
    const own = "import { agentApiHandlers } from '../agent-api'\n"
    for (const line of [
      "import { createAgentApiGate } from '../agent-api/gate'",
      "import { createAgentApiGate } from '@src/main/agent-api/index'"
    ])
      expect(check(GATE_ASSEMBLY, `${own}${line}\n${gate}`), line).toEqual([])
    for (const line of [
      'const createAgentApiGate = leak',
      'const { createAgentApiGate } = leak',
      'function createAgentApiGate() {}',
      "import { createAgentApiGate } from './leak'",
      "import { leak as createAgentApiGate } from '../agent-api'",
      "import createAgentApiGate from '../agent-api'"
    ])
      expect(check(GATE_ASSEMBLY, `${own}${line}\n${gate}`), line).toHaveLength(1)
    expect(check(GATE_ASSEMBLY, `${own}const build = (createAgentApiGate) => ${gate}`)).toHaveLength(1)

    const list = { [PLUGIN_LIST]: 'export function mainPlugins() {}' }
    const all = (line: string, use = 'switchMainPlugins(mainPlugins())') =>
      checkWith(list, ALL_ROUTES, `import { mainPlugins } from '../plugins'\n${line}\n${use}`)
    expect(all("import { switchMainPlugins } from '../plugins/switch'")).toEqual([])
    expect(all('const switchMainPlugins = leak')).toHaveLength(1)
    expect(all('', 'switchMainPlugins(leak(mainPlugins))')).toHaveLength(1)
  })

  it('das Tor und sein Verzeichnis geben handlerFor nicht heraus', () => {
    const gate = (body: string) => `export function createAgentApiGate({ contributed }) { ${body} }`
    const inner = 'const handlerFor = (id) => contributed.handlerFor(id); const has = (id) => !!handlerFor(id);'
    const offers = 'export function createContributedOperations() { return { handlerFor(id) {} } }'
    for (const [file, text] of [
      [GATE, gate(`${inner} return { has }`)],
      [GATE, `interface Parts { from: Pick<C, 'handlerFor'> }\nconst ask = (c) => c.handlerFor('a')\n${gate('ask()')}`],
      [CONTRIBUTED, `export interface C { handlerFor(id: string): H }\n${offers}`]
    ] as const)
      expect(check(file, text), text).toEqual([])
    for (const line of [
      'export const ask = (c, id) => c.handlerFor(id)',
      'export function ask(c, id) { return c.handlerFor(id)?.run() }',
      "export default (c) => c['handlerFor']",
      'const ask = (c) => c.handlerFor; export { ask as probe }',
      'const { handlerFor: ask } = made(); const more = () => ask; export const probe = { more }',
      'export let ask; const set = (c) => { ask = c.handlerFor }'
    ])
      for (const [file, factory] of [
        [GATE, 'createAgentApiGate'],
        [CONTRIBUTED, 'createContributedOperations']
      ] as const)
        expect(check(file, line), line).toEqual([`${file} → handlerFor, Zeile 1: verlässt ${factory} nicht`])
    for (const body of ['return { has, handlerFor }', 'return { ask: (id) => handlerFor(id) }', 'leak = handlerFor'])
      expect(check(GATE, gate(inner + body)), body).toHaveLength(1)
  })

  it('löst auch die Endungen .mjs und .cjs auf', () => {
    for (const [end, source] of [
      ['.mjs', '.mts'],
      ['.cjs', '.cts'],
      ['.js', '.tsx']
    ]) {
      const more = { [`${API}board/handlers${source}`]: 'export const board = () => ({})' }
      const specifier = `../../agent-api/board/handlers${end}`
      expect(checkWith(more, ROUTE, `import { board } from '${specifier}'`), end).toEqual([
        `${ROUTE} → board aus '${specifier}' (Handler: ${API}board/handlers${source})`
      ])
    }
    for (const path of ['view/handlers.mjs', 'handlers.js', 'view/.', 'view/show/..'])
      expect(
        checkWith({ [`${API}view/index.ts`]: '' }, ROUTE, `import { x } from '../../agent-api/${path}'`),
        path
      ).toHaveLength(1)
  })

  it.each([
    "module.require('../../agent-api/view/handlers')",
    "module['require']('../../agent-api/view/handlers')",
    "(require)('../../agent-api/view/handlers')",
    "import(('../../agent-api/view/handlers' as string))"
  ])('meldet auch %s', (text) => {
    expect(check(ROUTE, text)).toEqual([`${ROUTE} → * aus '../../agent-api/view/handlers' (Handler: ${VIEW})`])
    expect(check(ROUTE, text.replace('view/handlers', 'callers'))).toEqual([])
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
