/**
 * Dieselbe Antwort über alle Zugänge der Agenten-API (studio-ecs/35): Tor, CLI `minimap` und der Server `minimap` über
 * HTTP und stdio, mit echten Tokens, echtem Register und dem echten Katalog. `examples` verlangt je Operation eine
 * Eingabe; eine neue ohne Beispiel scheitert beim Übersetzen. Fenster gibt es nur, wo ein Test eines öffnet.
 */
import { PassThrough } from 'node:stream'
import { afterEach, describe, expect, it } from 'vitest'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import { runAgentApiStdio } from '@src/main/adapters/agent-api-stdio/serve'
import { jsonStudio } from '@src/main/adapters/app-data/studio-profile'
import { nodeMcpHttpHost } from '@src/main/adapters/mcp-http/http-host'
import {
  agentApiHandlers,
  callerOfTokens,
  createAccessRegister,
  createAgentApiGate,
  createAgentDoor,
  createCallerOf,
  createClientTokens,
  createSessionTokens,
  minimapMcpServer
} from '@src/main/agent-api'
import { runMinimapCli } from '@src/main/app/minimap-cli'
import { createEcsModel } from '@src/main/studio'
import type { GrantLevel } from '@src/shared/agent-api/access'
import { AGENT_TOKEN_HEADER, CLIENT_TOKEN_HEADER, SESSION_AGENT_ID } from '@src/shared/agent-api/caller-tokens'
import { AGENT_OPERATIONS, type AgentOperations } from '@src/shared/agent-api/catalog'
import { kebabOf } from '@src/shared/agent-api/cli-face'
import { AGENT_API_VERSION, type OperationIdOf } from '@src/shared/agent-api/define-operation'
import { agentApiReply, toolNameOf } from '@src/shared/agent-api/mcp-face'
import { absolutePath } from '@src/shared/brands'
import { recordMarking } from '@src/shared/studio/marking-replay'
import { memoryAgentDoor } from '@tests/fakes/agent-door'
import { memoryAppData } from '@tests/fakes/app-data'
import { oneProposal } from '@tests/fakes/autopilot-proposals'
import { memoryClientTokenFile } from '@tests/fakes/client-tokens'
import { recordingEvents } from '@tests/fakes/event-sink'
import { memoryFiles } from '@tests/fakes/memory-files'
import { sid } from '@tests/fakes/session-id'
import { fakeViewWindows } from '@tests/fakes/views'
import { fakeWindowCapture } from '@tests/fakes/window-capture'

type Id = OperationIdOf<AgentOperations>
type Input = Record<string, unknown>
type Tokens = Parameters<typeof callerOfTokens>[1]

const U = absolutePath('/u')
const probe = { top: 95, second: null, keyed: true }
const model = { id: 'studio:model' }
/** Eine aufgezeichnete Entscheidung, wie das Studio sie ausgibt. */
const recorded = recordMarking([95, 64, true], 30)
const record = 'value' in recorded ? recorded.value : ''
const examples: Record<Id, readonly [Input, ...Input[]]> = {
  'view.windows': [{}],
  'view.show': [{}, { window: 'window-1' }],
  'view.capture': [{}],
  'ecs.list': [{}, { version: 1 }],
  'ecs.inspect': [{}, { id: 'studio:candidate' }, model],
  'ecs.edit': [{ expected: null, gap: 32 }],
  'ecs.simulate': [probe, { ...probe, second: 64, keyed: false }],
  'ecs.explain': [{ ...probe, second: 64 }],
  'ecs.replay': [{ record }],
  'autopilots.events': [{}],
  'autopilots.list': [{}],
  'autopilots.propose': [
    { name: 'Prüfen', template: 'pruefen' },
    { name: 'Prüfen', workflow: 'pruefen', trigger: { event: 'ticket.moved', where: { to: 'done' } }, parallel: 2 }
  ],
  'autopilots.withdraw': [{ proposal: 'vorschlag-1' }]
}
const cases = AGENT_OPERATIONS.flatMap(({ id }) => examples[id].map((input) => [id, input] as const))

const ending: (() => unknown)[] = []
afterEach(async () => {
  for (const end of ending.splice(0).reverse()) await end()
})

/** Eine Eingabe als Flags der CLI. */
const flagsOf = (input: Input): string[] =>
  Object.entries(input).map(([key, value]) => {
    return `--${kebabOf(key)}=${typeof value === 'string' ? value : JSON.stringify(value)}`
  })

/** Eine App mit Tür und Endpunkt; jeder Zugang antwortet mit der Hülle `{ apiVersion, ok, result | reason }`. */
async function setup() {
  const windows = fakeViewWindows()
  const access = createAccessRegister({
    now: () => 1_000,
    timer: () => ({ dispose: () => {} }),
    events: recordingEvents(),
    platform: 'posix',
    preGranted: () => ({})
  })
  const sessions = createSessionTokens()
  const clients = createClientTokens({
    file: memoryClientTokenFile(),
    endAllOf: (holder) => access.endAllOf(holder),
    now: () => 1_000
  })
  await clients.load()
  const ecsModel = createEcsModel(memoryFiles({}), jsonStudio(memoryAppData().appData))
  const gate = createAgentApiGate({
    operations: AGENT_OPERATIONS,
    handlers: agentApiHandlers({
      views: windows.views,
      capture: fakeWindowCapture({ 1: { width: 40, height: 20, scale: 1 } }).capture,
      ecsModel: () => ecsModel,
      autopilots: oneProposal('vorschlag-1'),
      now: () => new Date('2026-12-25T10:00:00Z')
    }),
    access
  })
  const known = { sessions, clients }
  const door = memoryAgentDoor()
  await door.host.open(createAgentDoor({ gate, callerOf: (tokens) => callerOfTokens(known, tokens, 'cli') }))
  const server = minimapMcpServer({ operations: AGENT_OPERATIONS, gate, callerOf: createCallerOf(known) })
  const bound = await nodeMcpHttpHost().listen(0, { admit: () => ({ server: 'minimap', handler: server }) })
  if ('reason' in bound) throw new Error(bound.reason)
  const { port } = bound
  ending.push(() => bound.close())

  const cli = (args: string[], env: Record<string, string>) =>
    runMinimapCli({ argv: args, env, cwd: '/u', locale: 'de', door: door.client, writeFile: async () => {} })

  /** Die vier Zugänge eines Aufrufers; die MCP-Verbindungen bleiben über Aufrufe hinweg offen. */
  async function facesOf(tokens: Tokens) {
    const env: Record<string, string> = {
      ...(tokens.agentToken !== undefined && { MINIMAP_AGENT_TOKEN: tokens.agentToken }),
      ...(tokens.clientToken !== undefined && { MINIMAP_CLIENT_TOKEN: tokens.clientToken })
    }
    const http = new Client({ name: 'test', version: '1.0.0' })
    const headers = {
      authorization: 'Bearer t',
      ...(tokens.agentToken !== undefined && { [AGENT_TOKEN_HEADER]: tokens.agentToken }),
      ...(tokens.clientToken !== undefined && { [CLIENT_TOKEN_HEADER]: tokens.clientToken })
    }
    await http.connect(
      new StreamableHTTPClientTransport(new URL(`http://127.0.0.1:${port}/mcp/minimap`), {
        requestInit: { headers }
      })
    )
    ending.push(() => http.close())
    const stdio = stdioClient(door.client, env)
    return {
      gate: async (id: Id, input: Input) => {
        const caller = callerOfTokens(known, tokens, 'test')
        return agentApiReply(await gate.answer({ operation: id, caller, input })).structured
      },
      cli: async (id: Id, input: Input) => {
        const image = AGENT_OPERATIONS.some((operation) => operation.id === id && operation.image)
        const args = [...id.split('.'), ...flagsOf(input), ...(image ? ['--out', 'blick.png'] : []), '--json']
        return JSON.parse(String((await cli(args, env)).stdout)) as unknown
      },
      http: async (id: Id, input: Input) =>
        (await http.callTool({ name: toolNameOf(id), arguments: input })).structuredContent,
      stdio: (id: Id, input: Input) => stdio(toolNameOf(id), input)
    }
  }

  async function client(level?: GrantLevel) {
    const created = await clients.create('Codex', U)
    if ('reason' in created) throw new Error(created.reason)
    const { clientId } = created.entry
    if (level) access.grant({ kind: 'client', clientId }, U, level)
    return { clientId, token: created.token, faces: await facesOf({ clientToken: created.token }) }
  }

  const openWindow = () =>
    windows.views.changed(windows.open(1, U, { focused: true }), {
      subject: { kind: 'file', entry: 'README.md', line: 2 },
      included: true
    })
  return { access, cli, client, clients, ecsModel, facesOf, openWindow, sessions }
}

/** Der Server `minimap` über stdio, wie ihn ein Client startet: Zeilen hinein, Zeilen heraus. */
function stdioClient(door: ReturnType<typeof memoryAgentDoor>['client'], env: Record<string, string>) {
  const stdin = new PassThrough()
  const waiting = new Map<number, (result: { structuredContent: unknown }) => void>()
  const write = (text: string) => {
    for (const line of text.split('\n').filter(Boolean)) {
      const { id, result } = JSON.parse(line) as { id: number; result: { structuredContent: unknown } }
      waiting.get(id)?.(result)
    }
  }
  const done = runAgentApiStdio({ env, cwd: '/u', stdin, write, door })
  ending.push(() => (stdin.end(), done))
  let last = 0
  return async (name: string, input: Input) => {
    last += 1
    const id = last
    const answered = new Promise<{ structuredContent: unknown }>((resolve) => waiting.set(id, resolve))
    const call = { jsonrpc: '2.0', id, method: 'tools/call', params: { name, arguments: input } }
    stdin.write(`${JSON.stringify(call)}\n`)
    return (await answered).structuredContent
  }
}

type Faces = Awaited<ReturnType<Awaited<ReturnType<typeof setup>>['facesOf']>>
const FACES = ['gate', 'cli', 'http', 'stdio'] as const satisfies readonly (keyof Faces)[]

const refused = (reason: string) => ({ apiVersion: AGENT_API_VERSION, ok: false, reason })

/** Fragt alle Zugänge nacheinander und verlangt von jedem denselben Grund. */
async function allRefuse(faces: Faces, id: Id, input: Input, reason: string) {
  for (const face of FACES) expect(await faces[face](id, input), `${face} ${id}`).toEqual(refused(reason))
}

describe('Parität über Tor, CLI, HTTP-MCP und stdio-MCP', () => {
  it.each(cases)('%s %j: derselbe Wert für denselben Aufrufer', async (id, input) => {
    const answers = await Promise.all(
      FACES.map(async (face) => {
        // Je Zugang eine frische App: Auch eine schreibende Operation trifft überall denselben Stand.
        const app = await setup()
        app.openWindow()
        return (await app.client('control')).faces[face](id, input)
      })
    )
    expect(answers[0]).toMatchObject({ apiVersion: AGENT_API_VERSION, ok: true })
    for (const [at, face] of FACES.entries()) expect(answers[at], face).toEqual(answers[0])
  })

  it.each(cases)('%s %j: als JSON-Argument dieselbe Antwort wie mit Flags', async (id, input) => {
    const image = AGENT_OPERATIONS.some((operation) => operation.id === id && operation.image)
    const fixed = [...(image ? ['--out', 'blick.png'] : []), '--json']
    const answers = await Promise.all(
      [flagsOf(input), [JSON.stringify(input)]].map(async (said) => {
        const app = await setup()
        app.openWindow()
        const { token } = await app.client('control')
        return app.cli([...id.split('.'), ...said, ...fixed], { MINIMAP_CLIENT_TOKEN: token })
      })
    )
    expect(answers[0]).toMatchObject({ exitCode: 0 })
    expect(answers[1]).toEqual(answers[0])
  })

  it.each(cases)('%s %j: ohne Zugriff überall sofort derselbe Grund, ohne ein Fenster', async (id, input) => {
    const app = await setup()
    await allRefuse((await app.client()).faces, id, input, 'access-pending')
  })

  it('eine Session von Minimap bekommt mit ihrem Token überall dieselben Werte', async () => {
    const app = await setup()
    const { token } = app.sessions.issue({ agentId: SESSION_AGENT_ID, environment: U, sessionId: sid('s1') })
    const faces = await app.facesOf({ agentToken: token })
    for (const id of ['ecs.list', 'ecs.simulate'] as const) {
      const input = examples[id][0]
      const first = await faces.gate(id, input)
      expect(first).toMatchObject({ ok: true })
      for (const face of FACES) expect(await faces[face](id, input), `${face} ${id}`).toEqual(first)
    }
    await allRefuse(faces, 'ecs.inspect', model, 'access-pending')
  })
})

describe('Rechte und Widerruf über alle Zugänge', () => {
  it('zwei Clients: „Ansicht“ und „Sehen“ ändern nichts, „Steuern“ ändert, und beide lesen danach dasselbe', async () => {
    const app = await setup()
    const viewer = await app.client('view')
    const reader = await app.client('see')
    const writer = await app.client('control')
    const order = { expected: null, gap: 32 }
    await allRefuse(viewer.faces, 'ecs.edit', order, 'access-pending')
    await allRefuse(viewer.faces, 'ecs.inspect', model, 'access-pending')
    await allRefuse(reader.faces, 'ecs.edit', order, 'access-pending')
    expect(await app.ecsModel.read(U)).toMatchObject({ expected: null })
    expect(await writer.faces.cli('ecs.edit', order)).toMatchObject({ ok: true, result: { changed: true } })
    await allRefuse(writer.faces, 'ecs.edit', order, 'revision-changed')
    for (const face of FACES) {
      const read = await reader.faces[face]('ecs.inspect', model)
      expect(read, face).toEqual(await writer.faces.gate('ecs.inspect', model))
      expect(read, face).toMatchObject({ result: { model: { copy: { gap: 32 } } } })
    }
  })

  it('Widerruf zwischen Abfrage und Aktion: offene Verbindungen bekommen no-caller, geschrieben wird nichts', async () => {
    const app = await setup()
    const { clientId, faces } = await app.client('control')
    const other = await app.client('see')
    for (const face of FACES) expect(await faces[face]('ecs.inspect', model), face).toMatchObject({ ok: true })
    await app.clients.revoke(clientId)
    await allRefuse(faces, 'ecs.edit', { expected: null, gap: 32 }, 'no-caller')
    await allRefuse(faces, 'ecs.list', {}, 'no-caller')
    expect(await app.ecsModel.read(U)).toMatchObject({ expected: null })
    expect(await other.faces.http('ecs.inspect', model)).toMatchObject({ ok: true })
  })

  it('endet die Session, antworten alle Zugänge ihres Tokens access-revoked', async () => {
    const app = await setup()
    const issued = app.sessions.issue({ agentId: SESSION_AGENT_ID, environment: U, sessionId: sid('s1') })
    const faces = await app.facesOf({ agentToken: issued.token })
    expect(await faces.stdio('ecs.list', {})).toMatchObject({ ok: true })
    issued.end()
    await allRefuse(faces, 'ecs.list', {}, 'access-revoked')
  })
})

describe('minimap ecs auf der Kommandozeile', () => {
  it('mit Token antwortet das Tor, auch ohne --json; Gründe mit Exitcode ihrer Klasse', async () => {
    const app = await setup()
    const { token } = await app.client()
    const env = { MINIMAP_CLIENT_TOKEN: token }
    expect(await app.cli(['ecs', 'inspect'], env)).toMatchObject({
      stdout: '',
      stderr: 'Zugriff angefragt (access-pending)\n',
      exitCode: 3
    })
    expect(await app.cli(['ecs', 'edit', '--json'], env)).toEqual({
      stdout: `${JSON.stringify(refused('invalid-input'))}\n`,
      stderr: '',
      exitCode: 2
    })
  })

  it('Flags fragen auch ohne Token das Tor', async () => {
    const app = await setup()
    expect(await app.cli(['ecs', 'inspect', '--id', 'studio:model', '--json'], {})).toEqual({
      stdout: `${JSON.stringify(refused('no-caller'))}\n`,
      stderr: '',
      exitCode: 3
    })
    expect((await app.cli(['ecs', 'edit', '--help'], {})).stdout).toContain('--expected <json> --gap <integer>')
  })

  it('ein JSON-Argument, explain und replay gehen durchs Tor: gleiche Rechte, gleiche Wirkung', async () => {
    const app = await setup()
    const viewer = { MINIMAP_CLIENT_TOKEN: (await app.client('view')).token }
    const writer = { MINIMAP_CLIENT_TOKEN: (await app.client('control')).token }
    const edit = ['ecs', 'edit', '{"expected":null,"gap":32}']
    for (const args of [
      ['ecs', 'list'],
      ['ecs', 'inspect', '{}'],
      ['ecs', 'explain', JSON.stringify(probe)],
      ['ecs', 'replay', JSON.stringify({ record })]
    ]) {
      expect(await app.cli(args, {}), args.join(' ')).toMatchObject({ stdout: '', exitCode: 3 })
    }
    expect(await app.cli(['ecs', 'explain', JSON.stringify(probe)], viewer)).toMatchObject({ exitCode: 0 })
    expect(await app.cli(edit, viewer)).toMatchObject({ stderr: 'Zugriff angefragt (access-pending)\n', exitCode: 3 })
    expect(await app.ecsModel.read(U)).toMatchObject({ expected: null })
    expect(await app.cli(edit, writer)).toMatchObject({ exitCode: 0 })
    expect(await app.ecsModel.read(U)).toMatchObject({ model: { copy: { gap: 32 } } })
    expect(await app.cli(edit, writer)).toMatchObject({ stderr: 'Konflikt (revision-changed)\n', exitCode: 6 })
  })

  it('eine Aufzeichnung, die nicht mehr stimmt, ist record-mismatch, Exitcode 1', async () => {
    const app = await setup()
    const { token } = await app.client('view')
    const changed = JSON.parse(record) as { expected: object }
    const other = JSON.stringify({ ...changed, expected: { rule: 'anders', decision: 'missing' } })
    const args = ['ecs', 'replay', JSON.stringify({ record: other }), '--json']
    expect(await app.cli(args, { MINIMAP_CLIENT_TOKEN: token })).toEqual({
      stdout: `${JSON.stringify(refused('record-mismatch'))}\n`,
      stderr: '',
      exitCode: 1
    })
  })
})
