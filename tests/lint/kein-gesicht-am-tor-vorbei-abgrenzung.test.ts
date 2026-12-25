// Weitere Proben der Regel „Kein Gesicht ruft einen Handler am Tor vorbei“ (agenten-zugriff/50): wer zu den Handlern
// zählt, wer das Tor holt und was die Regel nicht fälschlich meldet. Die Regel steht in `./handler-importe.ts`.
import { describe, expect, it } from 'vitest'
import { API, API_INDEX, GATE, GATE_ASSEMBLY, isHandlerFile, PLUGIN_LIST } from './handler-importe'
import {
  check,
  checkWith,
  DOOR,
  INTERACTIONS,
  MAIN_PART,
  OPERATIONS,
  PART,
  ROUTE,
  VIEW
} from './handler-importe.testutil'

describe('Die Regel zum Tor trennt Handler von ihren Nachbarn (agenten-zugriff/50)', () => {
  it('ein Handler des Kerns holt keinen einer Erweiterung', () => {
    const PEEK = `${API}show/peek.ts`
    for (const [name, specifier, origin] of [
      ['interactionHandlers', '../../ipc/plugins/interactions/operations', OPERATIONS],
      ['main', '../../ipc/plugins/interactions', MAIN_PART],
      ['mainPlugins', '../../ipc/plugins', PLUGIN_LIST]
    ] as const)
      expect(
        checkWith({ [MAIN_PART]: PART, [PLUGIN_LIST]: '' }, PEEK, `import { ${name} } from '${specifier}'`),
        name
      ).toEqual([`${PEEK} → ${name} aus '${specifier}' (Handler: ${origin})`])
  })

  it('das Tor holt nur der Zusammenbau, der Einstieg reicht es weiter', () => {
    const more = {
      [GATE]: 'export function createAgentApiGate() {}\nexport const callerScope = 1',
      [API_INDEX]: "export { callerScope, createAgentApiGate, createAgentApiGate as probe } from './gate'"
    }
    for (const [file, name, specifier] of [
      [ROUTE, 'createAgentApiGate', '../../agent-api'],
      [ROUTE, 'createAgentApiGate', '../../agent-api/gate'],
      [ROUTE, 'probe', '../../agent-api'],
      [VIEW, 'createAgentApiGate', '../gate'],
      [DOOR, 'createAgentApiGate', './gate']
    ] as const)
      expect(checkWith(more, file, `import { ${name} } from '${specifier}'`), file).toEqual([
        `${file} → ${name} aus '${specifier}' (Tor: ${GATE})`
      ])
    expect(checkWith(more, DOOR, "import * as gate from './gate'")).toHaveLength(1)
    expect(checkWith(more, ROUTE, "import { callerScope } from '../../agent-api'")).toEqual([])
    expect(checkWith(more, ROUTE, "import type { createAgentApiGate } from '../../agent-api'")).toEqual([])
    expect(checkWith(more, GATE_ASSEMBLY, "import { createAgentApiGate } from '../agent-api'")).toEqual([])
    expect(checkWith(more, API_INDEX, "import { createAgentApiGate } from './gate'")).toHaveLength(1)
  })

  it.each([
    ['in einem frühen return', 'if (early) { return { handlerFor } } return {}', 1],
    ['in try und catch', 'try { return { ask: handlerFor } } catch { return handlerFor }', 2],
    ['nur in einer inneren Funktion', 'const has = (id) => { return handlerFor(id) }; return {}', 0]
  ])('das Tor und handlerFor %s', (_, body, findings) => {
    expect(check(GATE, `export function createAgentApiGate() { ${body} }`)).toHaveLength(findings)
  })

  it('eine Hülle direkt in agent-api um einen hereingereichten Handler ist keine Handler-Datei', () => {
    const wrap = 'src/main/agent-api/wrap.ts'
    for (const text of [
      'export const wrap = ({ scope, run }) => ({ scope: async (r) => scope(r), run: async (r) => run(r) })',
      'export function wrap({ scope, open }: H) { return { scope, open: async (r) => open(r) } }',
      'export const wrap = ({ scope, run }) => ({ scope, run })'
    ])
      expect(checkWith({ [wrap]: text }, OPERATIONS, "import { wrap } from '../../../agent-api/wrap'"), text).toEqual(
        []
      )
    for (const text of [
      'export const wrap = ({ scope }) => ({ scope, run: async () => ({}) })',
      'export const wrap = ({ scope, open }) => ({ scope, run: () => open() })',
      'export const wrap = (parts) => ({ scope: parts.scope, run: () => other.run() })'
    ])
      expect(isHandlerFile(wrap, text), text).toBe(true)
    // Außerhalb des Kerns bleibt auch die Hülle eine Handler-Datei.
    expect(isHandlerFile(`${INTERACTIONS}wrap.ts`, 'const wrap = ({ scope, run }) => ({ scope, run })')).toBe(true)
  })

  it('eine Erweiterung darf ihre Handler auf mehrere Dateien teilen', () => {
    const more = {
      [`${INTERACTIONS}more/show.ts`]: 'export const show = { scope, run() {} }',
      [MAIN_PART]: PART
    }
    expect(
      checkWith(more, OPERATIONS, "import { show } from './more/show'\nconst a: OperationHandlers = show")
    ).toEqual([])
    for (const [file, load] of [
      [`${INTERACTIONS}export.ts`, "import { show } from './more/show'"],
      [OPERATIONS, "import { main } from './index'\nconst a: OperationHandlers = main"],
      [
        'src/main/ipc/plugins/inbox/operations.ts',
        "import { show } from '../interactions/more/show'\nconst a = { scope, run }"
      ],
      ['src/main/tickets/operations.ts', `import { show } from '@${INTERACTIONS}more/show'\nconst a = { scope, run }`]
    ] as const)
      expect(checkWith(more, file, load), file).toHaveLength(1)
  })

  it('das Tor selbst ist keine Handler-Datei, auch wenn es openStream die Felder eines Handlers gibt', () => {
    const gate = `export const callerScope = 1
export function createAgentApiGate() { return openStream({ scope, open: () => scope }) }`
    expect(isHandlerFile(GATE, gate)).toBe(false)
    expect(checkWith({ [GATE]: gate }, VIEW, "import { callerScope } from '../gate'")).toEqual([])
    expect(
      checkWith({ [GATE]: gate }, ROUTE, "import { createAgentApiGate } from '../../agent-api/gate'")
    ).toHaveLength(1)
  })

  it.each([
    ["{ scope: 'project', open: true }", false],
    ["{ scope, run: 'npm test' }", false],
    ['{ scope: 1, open }', false],
    ['{ scope, open: true }', false],
    ['{ scope: `${a}` as Scope, open() {} }', false],
    ['{ scope, open }', true],
    ['{ scope: callerScope, run: made() }', true]
  ])('%s gilt als Handler: %s', (text, isHandler) => {
    expect(isHandlerFile('src/main/skills/probe.ts', `export const made = ${text}`)).toBe(isHandler)
  })

  it('ein Typ darf handlerFor nennen', () => {
    for (const text of [
      "type Ask = Pick<ContributedOperations, 'handlerFor'>",
      'interface Ask { handlerFor(id: string): void }',
      "const ask = (from: ContributedOperations['handlerFor']) => from"
    ])
      expect(check(ROUTE, text), text).toEqual([])
    expect(check(ROUTE, 'const ask = { get it() { return operations.handlerFor } }')).toHaveLength(1)
  })

  it('in mainPlugins gehört nur ein Haupt-Teil, kein einzelner Handler', () => {
    const load = "import { interactionHandlers } from './interactions/operations'"
    const list = 'export function mainPlugins() { return { interactions: interactionHandlers } }'
    expect(check(PLUGIN_LIST, `${load}\n${list}`)).toEqual([
      `${PLUGIN_LIST} → interactionHandlers aus './interactions/operations' (Handler: ${OPERATIONS})`
    ])
  })
})
