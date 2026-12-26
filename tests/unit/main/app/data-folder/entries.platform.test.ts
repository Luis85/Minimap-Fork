/**
 * Regeltest (agenten-zugriff/65): Jede Operation des Katalogs, jedes Werkzeug jedes MCP-Servers und der Schleife lokaler
 * Modelle und jede Methode der API v1 sagt genau einmal, ob sie Dateien berührt: „keine Dateien“ (`none`), „durch die
 * Regel“ (`rule`), „eigene Regel“ (`own`, nur `view.show` und `view.capture`) oder „nur der Mensch“ (`human`). Die Namen kommen aus Katalog,
 * Werkzeuglisten und Vertrag; hat ein Eintrag oben in seiner Eingabe mehrere `kind` oder `scope`, braucht jede ihre Zeile.
 *
 * Die Angabe allein genügt nicht: `none` läuft bis zu seiner Antwort über Ports, die bei jedem Aufruf scheitern, `rule`
 * durch die gemeinsame Probe (`tests/files/data-folder-probe.ts`). Die Server
 * „inbox“ und „work-contexts“ und `report_result` rufen eigene Tests (`test` in der Zeile).
 */
import { existsSync } from 'node:fs'
import { toJsonSchema } from '@valibot/to-json-schema'
import { describe, expect, it } from 'vitest'
import { createToolRegistry, minimapTools } from '@src/main/local-agent'
import { workContextTools } from '@src/main/adapters/work-context-mcp/tools'
import { inboxMcpTools } from '@src/main/agent-inbox'
import type { EnvironmentFiles } from '@src/main/ports/environment-files'
import { AGENT_OPERATIONS } from '@src/shared/agent-api/catalog'
import { KERNEL_OPERATIONS } from '@src/shared/agent-api/kernel-operations'
import { absolutePath } from '@src/shared/brands'
import { events } from '@src/shared/contract/events/subscribe'
import { extensionApi } from '@src/shared/contract/extension-api'
import { EXTENSION_TOOL_NAMES } from '@src/shared/extension-tools/tools'
import { interactionOperations } from '@src/shared/plugins/interactions/operations'
import { MAIL_TOOL_NAMES } from '@src/shared/sessions/mail-tools'
import { CHECK_TOOL_NAMES } from '@src/shared/studio/check-tab'
import { DEV_TOOL_NAMES } from '@src/shared/studio/dev-browser'
import { callEcs, ecsOperations } from '@src/shared/studio/ecs-operations'
import { REPORT_RESULT } from '@src/shared/studio/studio-tool'
import { asObject } from '@src/shared/util/as-object'
import { sid } from '@tests/fakes/session-id'
import {
  ANSWERED,
  EXTENSION_API_ROWS,
  extensionApiOver,
  gateOver,
  KERNEL_ROWS,
  record,
  succeeded,
  type OperationRow
} from '@tests/files/data-folder-operations'
import { EVENT_ROWS } from '@tests/files/data-folder-events'
import { probe, untouchable, type ProbeEntry } from '@tests/files/data-folder-probe'
import {
  EXTENSION_ROWS,
  FOLDER_ROWS,
  folderRegistry,
  INBOX_ROWS,
  MAIL_ROWS,
  OWN_ROWS,
  ownRegistry,
  STUDIO_ROWS,
  WORK_CONTEXT_ROWS
} from '@tests/files/data-folder-tools'
import { studioOver } from '@tests/files/data-folder-studio'
import { codex, ownAgent } from '@tests/support/agent-api-example'
import { app, content, type Id } from '../../ipc/plugins/interactions/operations.testutil'
import { INTERACTION_ROWS, type InteractionRun } from './interaction-rows'

const LIMIT = { timeout: 60_000 }
const root = absolutePath(process.cwd())
const nowhere = (touched: string[]) => untouchable<EnvironmentFiles>('files', touched)

/** Die Zeilen, die ein Eintrag braucht: er selbst, oder je Wert von `kind` oder `scope` oben in seiner Eingabe eine. */
export function linesOf(name: string, schema: unknown): string[] {
  const values = new Set<string>()
  const visit = (part: unknown): void => {
    const node = asObject(part)
    for (const key of ['anyOf', 'oneOf', 'allOf']) if (Array.isArray(node[key])) (node[key] as unknown[]).forEach(visit)
    for (const field of ['kind', 'scope']) {
      const found = asObject(asObject(node['properties'])[field])
      for (const value of [found['const'], ...((found['enum'] as unknown[] | undefined) ?? [])])
        if (typeof value === 'string') values.add(value)
    }
  }
  visit(schema)
  return values.size > 1 ? [...values].map((value) => `${name}#${value}`) : [name]
}

/** Was fehlt oder zu viel ist zwischen den Zeilen, die es braucht, und denen, die dastehen. */
export function gaps(wanted: readonly string[], rows: Readonly<Record<string, unknown>>) {
  return {
    without: wanted.filter((line) => !Object.hasOwn(rows, line)),
    unknown: Object.keys(rows).filter((line) => !wanted.includes(line))
  }
}
const complete = { without: [], unknown: [] }
const ownRules = (rows: Readonly<Record<string, OperationRow>>): string[] =>
  Object.entries(rows).flatMap(([name, row]) => (row.files === 'own' ? [name] : []))

describe('jeder Eintrag hat genau eine Angabe', () => {
  it('die Operationen des Katalogs', () => {
    const wanted = AGENT_OPERATIONS.flatMap(({ id, input }) =>
      linesOf(id, toJsonSchema(input, { errorMode: 'ignore' }))
    )
    expect(gaps(wanted, { ...KERNEL_ROWS, ...INTERACTION_ROWS })).toEqual(complete)
    expect(AGENT_OPERATIONS).toHaveLength(KERNEL_OPERATIONS.length + interactionOperations.length)
  })

  it('die Methoden der API v1', () => {
    const requests = Object.entries(extensionApi).filter(([, entry]) => entry.kind !== 'event')
    const wanted = requests.flatMap(([name, entry]) =>
      linesOf(name, 'input' in entry ? toJsonSchema(entry.input as never, { errorMode: 'ignore' }) : {})
    )
    expect(gaps(wanted, EXTENSION_API_ROWS)).toEqual(complete)
  })

  it('die Ereignisse der API v1', () => {
    // `extension` ist kein Aufruf, sondern der Kanal eigener Ereignisse im Abo.
    const wanted = Object.entries(events).flatMap(([name, entry]) => (entry.kind === 'event' ? [] : [name]))
    expect(gaps(wanted, EVENT_ROWS)).toEqual(complete)
  })

  it('die Werkzeuge jedes MCP-Servers und der eigenen Schleife', () => {
    const files = nowhere([])
    const names = (tools: readonly { name: string }[]) => tools.map(({ name }) => name)
    expect(gaps(names(folderRegistry({ files }).list()), FOLDER_ROWS)).toEqual(complete)
    expect(gaps(names(ownRegistry({ files }).list()), OWN_ROWS)).toEqual(complete)
    expect(gaps(EXTENSION_TOOL_NAMES, EXTENSION_ROWS)).toEqual(complete)
    expect(gaps(MAIL_TOOL_NAMES, MAIL_ROWS)).toEqual(complete)
    expect(gaps(names(inboxMcpTools), INBOX_ROWS)).toEqual(complete)
    expect(gaps(names(workContextTools), WORK_CONTEXT_ROWS)).toEqual(complete)
    const studio = [REPORT_RESULT, ...CHECK_TOOL_NAMES, ...DEV_TOOL_NAMES, ...ecsOperations.map(({ tool }) => tool)]
    expect(gaps(studio, STUDIO_ROWS)).toEqual(complete)
  })

  it('ein Verweis auf einen eigenen Test führt zu ihm', () => {
    const rows = Object.entries({ ...INBOX_ROWS, ...WORK_CONTEXT_ROWS, ...STUDIO_ROWS })
    for (const [name, row] of rows) if ('test' in row) expect(existsSync(row.test), name).toBe(true)
  })

  it('„nur der Mensch“ steht genau an Operationen, die Dateien berühren und jeden anderen abweisen', async () => {
    const rows = Object.entries(KERNEL_ROWS).flatMap(([id, row]) => (row.files === 'human' ? [id] : []))
    expect(rows).toEqual([
      'board.set-status',
      'board.save-local-template',
      'board.delete-local-template',
      'board.seed-local-templates',
      'board.add-review-note',
      'board.edit-review-note',
      'board.publish-review-note',
      'board.withdraw-objection',
      'board.remove-review-note',
      'board.hand-off-review-notes',
      'board.confirm-review-notes',
      'board.reopen-confirmed-notes'
    ])
    for (const id of rows) {
      expect(KERNEL_OPERATIONS.find((one) => one.id === id)).toMatchObject({ callers: 'human' })
      for (const caller of [codex, ownAgent]) {
        const touched: string[] = []
        const { gate } = gateOver({ environment: root, files: nowhere(touched) })
        expect(await gate.answer({ operation: id, caller: { ...caller, environment: root }, input: {} })).toEqual({
          reason: 'human-only'
        })
        expect(touched).toEqual([])
      }
    }
  })

  it('eine eigene Regel haben nur view.show und view.capture', () => {
    expect(ownRules({ ...KERNEL_ROWS, ...EXTENSION_API_ROWS })).toEqual(['view.show', 'view.capture'])
  })
})

describe('Gegenproben der Angaben', () => {
  it('ein neuer Eintrag ohne Angabe und einer, den es nicht mehr gibt', () => {
    expect(gaps(['a', 'b'], { a: 1, weg: 1 })).toEqual({ without: ['b'], unknown: ['weg'] })
  })
  it('eine neue Art braucht ihre Zeile', () => {
    const schema = { anyOf: ['app', 'folder'].map((scope) => ({ properties: { scope: { const: scope } } })) }
    expect(linesOf('x', schema)).toEqual(['x#app', 'x#folder'])
    expect(gaps(linesOf('x', schema), { 'x#app': 1 }).without).toEqual(['x#folder'])
    expect(linesOf('x', { properties: { kind: { enum: ['eine'] } } })).toEqual(['x'])
  })
  it('eine „eigene Regel“ an einem dritten Eintrag', () => {
    expect(ownRules({ ...KERNEL_ROWS, 'open.file': { files: 'own' } })).toEqual([
      'view.show',
      'view.capture',
      'open.file'
    ])
  })
})

/** Alle Zeilen `none` und `rule` mit Eingabe oder Probe. */
const only = <K extends 'none' | 'rule'>(rows: Readonly<Record<string, object>>, files: K, field: string) =>
  Object.entries(rows).filter(([, row]) => 'files' in row && row.files === files && field in row)

describe('„keine Dateien“ ruft keinen Port für Dateien', () => {
  /** Ein Aufruf zählt nur mit seiner Antwort: ein Wert oder ein Grund, den nur der Handler gibt. */
  function reached(answer: unknown): void {
    if (typeof answer === 'object' && answer !== null && 'reason' in answer) expect(ANSWERED).toContain(answer.reason)
    else expect(answer).toBeDefined()
  }

  it.each(only(KERNEL_ROWS, 'none', 'input'))('%s', LIMIT, async (id, row) => {
    const touched: string[] = []
    const { input } = row as { input: unknown }
    const { answer } = await gateOver({ environment: root, files: nowhere(touched) }).answer(id, input)
    reached(answer)
    expect(touched).toEqual([])
  })

  it.each(Object.entries(INTERACTION_ROWS).filter(([, row]) => row.files === 'none'))(
    '%s',
    LIMIT,
    async (line, row) => {
      const touched: string[] = []
      const [id = ''] = line.split('#')
      const run: InteractionRun = app({ environmentFiles: nowhere(touched) }).run()
      let input: object = 'input' in row ? (row.input as object) : {}
      if ('asked' in row) {
        const { interactionId } = await run.value('interactions.create', { requestKey: 'k0', content })
        input = row.asked(String(interactionId))
      }
      const answer = await run.answer(id as Id, input)
      // Eine Komponente, die es nicht gibt, ist auch eine Antwort des Handlers.
      if (line !== 'interactions.template#component') expect(answer).toMatchObject({ ok: true })
      else expect(answer).toEqual({ reason: 'unsupported', detail: { path: '/id' } })
      expect(touched).toEqual([])
    }
  )

  it.each(only(EXTENSION_API_ROWS, 'none', 'input'))('API v1: %s', LIMIT, async (line, row) => {
    const touched: string[] = []
    const api = extensionApiOver({ environment: root, files: nowhere(touched) })
    const [method = ''] = line.split('#')
    const { input } = row as { input: unknown }
    const inEnvironment = ['sessions', 'startSession'].includes(method)
      ? { ...asObject(input), environment: root }
      : input
    if (method === 'log') api.log(input)
    else {
      const answer = await api.call(method as 'active', inEnvironment)
      if (method === 'startSession') expect(answer).toEqual({ reason: 'unknown-template' })
      else reached(answer)
    }
    expect(touched).toEqual([])
  })

  it.each(only(MAIL_ROWS, 'none', 'input'))('Mail: %s', async (name, row) => {
    const mail = async () => ({ value: 'angenommen' })
    const registry = createToolRegistry(await minimapTools({}, { folder: root, sessionId: sid('a'), mail }))
    const step = await registry.call(name, (row as { input: unknown }).input, { folder: root, callId: 'c1' })
    expect(step.kind === 'result' ? step.result : await step.apply()).toEqual({ text: 'angenommen' })
  })

  it.each(only(STUDIO_ROWS, 'none', 'dev'))('Studio: %s', async (name, row) => {
    const touched: string[] = []
    const studio = await studioOver({ environment: root, files: nowhere(touched) })
    const reply = await studio.call(name, (row as { dev: object }).dev)
    expect(reply).toMatchObject({ ok: true })
    expect(touched).toEqual([])
    // Gegenprobe: Mit derselben Verbindung fällt ein Werkzeug auf, das eine Datei liest.
    await studio.call('open_dev_browser').catch(() => undefined)
    expect(touched).toEqual(['files.readText'])
  })

  it.each(only(STUDIO_ROWS, 'none', 'input'))('Studio: %s', async (name, row) => {
    const operation = ecsOperations.find(({ tool }) => tool === name)!
    const { input = { record } } = row as { input: unknown }
    expect(await callEcs(operation.id, input)).not.toHaveProperty('reason')
  })

  it('Gegenprobe: eine falsche Angabe fällt auf, eine ungültige Eingabe auch', async () => {
    const touched: string[] = []
    const gate = gateOver({ environment: root, files: nowhere(touched) })
    const { answer } = await gate.answer('open.file', { file: 'README.md' })
    expect(touched).toEqual(['files.resolve'])
    expect(() => reached(answer)).toThrow()
    const invalid = await gate.answer('open.session', { sitzung: 1 })
    expect(() => reached(invalid.answer)).toThrow()
  })
})

describe('„durch die Regel“ besteht die gemeinsame Probe', () => {
  const byRule = { ...KERNEL_ROWS, ...INTERACTION_ROWS }
  it.each(only(byRule, 'rule', 'probe'))('%s', LIMIT, async (_id, row) => {
    expect(await probe(await (row as { probe(): ProbeEntry | Promise<ProbeEntry> }).probe())).toEqual([])
  })
  it.each(only(EXTENSION_API_ROWS, 'rule', 'probe'))('API v1: %s', LIMIT, async (_id, row) => {
    expect(await probe(await (row as { probe(): ProbeEntry | Promise<ProbeEntry> }).probe())).toEqual([])
  })
  it.each(only(EVENT_ROWS, 'rule', 'probe'))('Ereignisse der API v1: %s', LIMIT, async (_id, row) => {
    expect(await probe(await (row as { probe(): ProbeEntry | Promise<ProbeEntry> }).probe())).toEqual([])
  })
  it.each([
    ...only(FOLDER_ROWS, 'rule', 'probe').map(([name, row]) => [`folder: ${name}`, row] as const),
    ...only(OWN_ROWS, 'rule', 'probe').map(([name, row]) => [`eigene Schleife: ${name}`, row] as const),
    ...only(STUDIO_ROWS, 'rule', 'probe').map(([name, row]) => [`Studio: ${name}`, row] as const),
    ...only(EXTENSION_ROWS, 'rule', 'probe').map(([name, row]) => [`extensions: ${name}`, row] as const)
  ])('%s', LIMIT, async (_name, row) => {
    expect(await probe((row as { probe: ProbeEntry }).probe)).toEqual([])
  })

  it('Gegenprobe: ohne die Regel ist derselbe Eintrag undicht', LIMIT, async () => {
    const { probe: entry } = FOLDER_ROWS['read_file'] as { probe: ProbeEntry }
    const without: ProbeEntry = {
      ...entry,
      situations: ['above'],
      call: (world, caller) => {
        const { dataFolder: _rule, ...files } = world.files
        return entry.call({ ...world, files }, caller)
      }
    }
    expect(await probe(without)).toEqual(['above/recipient: Inhalt'])
  })

  it('der Fenster-Teil einer vertrauten Erweiterung liest wie der Besitzer', async () => {
    const row = EXTENSION_API_ROWS['readFile'] as { probe(): ProbeEntry }
    const leaks = await probe({
      ...row.probe(),
      situations: ['above'],
      call: async (world) => {
        const entry = world.entry(Object.keys(row.probe().stored)[0]!)
        return extensionApiOver(world).call('readFile', { environment: world.environment, entry }, true)
      }
    })
    expect(leaks).toEqual(['above/extension: Inhalt', 'above/extension: Name'])
    expect(succeeded({ reason: 'x' })).toBe('')
  })
})
