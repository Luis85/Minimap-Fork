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
import { complete, gaps, linesOf, only } from '@tests/files/data-folder-lines'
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
import { MAIL_TOOL_NAMES } from '@src/shared/sessions/mail-tools'
import { asObject } from '@src/shared/util/as-object'
import { sid } from '@tests/fakes/session-id'
import {
  ANSWERED,
  EXTENSION_API_ROWS,
  extensionApiOver,
  gateOver,
  KERNEL_ROWS,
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
  WORK_CONTEXT_ROWS
} from '@tests/files/data-folder-tools'
import { codex, ownAgent } from '@tests/support/agent-api-example'

const LIMIT = { timeout: 60_000 }
const root = absolutePath(process.cwd())
const nowhere = (touched: string[]) => untouchable<EnvironmentFiles>('files', touched)

const ownRules = (rows: Readonly<Record<string, OperationRow>>): string[] =>
  Object.entries(rows).flatMap(([name, row]) => (row.files === 'own' ? [name] : []))

describe('jeder Eintrag hat genau eine Angabe', () => {
  it('die Operationen des Katalogs', () => {
    const wanted = KERNEL_OPERATIONS.flatMap(({ id, input }) =>
      linesOf(id, toJsonSchema(input, { errorMode: 'ignore' }))
    )
    expect(gaps(wanted, KERNEL_ROWS)).toEqual(complete)
    expect(AGENT_OPERATIONS).toEqual(expect.arrayContaining([...KERNEL_OPERATIONS]))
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
  })

  it('ein Verweis auf einen eigenen Test führt zu ihm', () => {
    const rows = Object.entries({ ...INBOX_ROWS, ...WORK_CONTEXT_ROWS })
    for (const [name, row] of rows) if ('test' in row) expect(existsSync(row.test), name).toBe(true)
  })

  it('„nur der Mensch“ steht genau an Operationen, die Dateien berühren und jeden anderen abweisen', async () => {
    const rows = Object.entries(KERNEL_ROWS).flatMap(([id, row]) => (row.files === 'human' ? [id] : []))
    expect(rows).toEqual([
      'board.set-status',
      'board.save-local-template',
      'board.delete-local-template',
      'board.seed-local-templates',
      'board.choose-extra',
      'board.add-review-note',
      'board.edit-review-note',
      'board.publish-review-note',
      'board.withdraw-objection',
      'board.remove-review-note',
      'board.hand-off-review-notes',
      'board.confirm-review-notes',
      'board.reopen-confirmed-notes',
      'board.decide-ticket',
      'board.quick-accept-ticket',
      'board.adopt-independent-review',
      'board.set-feature-autopilot',
      'board.set-feature-fastlane',
      'board.set-independent-review',
      'workflows.skill-write',
      'workflows.skill-rename',
      'workflows.skill-remove',
      'workflows.grant',
      'workflows.activate',
      'workflows.pending-grant-requests',
      'workflows.decide-grant-request',
      'feedback.list',
      'feedback.read',
      'feedback.save',
      'feedback.remove',
      'feedback.prepare-restart',
      'feedback.restart',
      'feedback.preview',
      'feedback.publish',
      'feedback.reconcile'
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

  it('eine eigene Regel haben nur view.show, view.capture und chat.subscribe', () => {
    expect(ownRules({ ...KERNEL_ROWS, ...EXTENSION_API_ROWS })).toEqual(['view.show', 'view.capture', 'chat.subscribe'])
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
  it('eine „eigene Regel“ an einem weiteren Eintrag', () => {
    expect(ownRules({ ...KERNEL_ROWS, 'open.file': { files: 'own' } })).toEqual([
      'view.show',
      'view.capture',
      'open.file',
      'chat.subscribe'
    ])
  })
})

describe('„keine Dateien“ ruft keinen Port für Dateien', () => {
  /** Ein Aufruf zählt nur mit seiner Antwort: ein Wert oder ein Grund, den nur der Handler gibt. */
  function reached(answer: unknown): void {
    if (typeof answer === 'object' && answer !== null && 'reason' in answer) expect(ANSWERED).toContain(answer.reason)
    else expect(answer).toBeDefined()
  }

  it.each(only(KERNEL_ROWS, 'none', 'input'))('%s', LIMIT, async (id, row) => {
    const touched: string[] = []
    const { input } = row as { input: unknown }
    const { answer } = await gateOver({ environment: root, files: nowhere(touched) }).answer(id.split('#')[0]!, input)
    reached(answer)
    expect(touched).toEqual([])
  })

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
  it.each(only(KERNEL_ROWS, 'rule', 'probe'))('%s', LIMIT, async (_id, row) => {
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
    expect(await probe(without)).toEqual(['above/recipient: Inhalt', 'above/recipient: Inhalt von Zugangsdaten'])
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
    expect(leaks).toEqual([
      'above/extension: Inhalt',
      'above/extension: Name',
      'above/extension: Inhalt von Zugangsdaten'
    ])
    expect(succeeded({ reason: 'x' })).toBe('')
  })
})
