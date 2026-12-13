import { strict as assert } from 'node:assert'
import { randomUUID } from 'node:crypto'
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'
import { Server } from '@modelcontextprotocol/sdk/server/index.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js'
import * as v from 'valibot'

const build = 'agent:builder'
const review = 'agent:reviewer'
const address = v.picklist([build, review])
const id = v.pipe(v.string(), v.uuid())
const message = v.strictObject({
  id,
  from: address,
  to: address,
  kind: v.picklist(['assignment', 'result']),
  parent: v.nullable(id),
  body: v.string()
})
const schemas = {
  list_messages: v.strictObject({}),
  delegate: v.strictObject({ to: address, goal: v.string() }),
  reply: v.strictObject({ parent: id, body: v.string() })
}

function tools() {
  const string = { type: 'string' }
  return [
    ['list_messages', {}],
    ['delegate', { to: string, goal: string }],
    ['reply', { parent: string, body: string }]
  ].map(([name, properties]) => ({
    name,
    inputSchema: { type: 'object', properties, required: Object.keys(properties), additionalProperties: false }
  }))
}

// Die Ablage im isolierten Versuchsordner enthält nur die beiden Nachrichten dieser Probe.
async function readMessages(root) {
  const messages = []
  for (const entry of await readdir(root)) {
    const text = await readFile(join(root, entry), 'utf8')
    const [opening, header, closing, ...body] = text.split('\n')
    if (opening !== '---' || closing !== '---') return { reason: 'invalid_input' }
    // JSON in einer Zeile ist eine Teilmenge des YAML-Frontmatters.
    const decoded = v.safeParse(v.pipe(v.string(), v.parseJson()), header)
    if (!decoded.success) return { reason: 'invalid_input' }
    const parsed = v.safeParse(message, { ...decoded.output, body: body.join('\n') })
    if (!parsed.success) return { reason: 'invalid_input' }
    messages.push(parsed.output)
  }
  return { value: messages }
}

async function execute(root, actor, params) {
  if (!Object.hasOwn(schemas, params.name)) return { reason: 'invalid_input' }
  const input = v.safeParse(schemas[params.name], params.arguments)
  if (!input.success) return { reason: 'invalid_input' }
  const stored = await readMessages(root)
  if ('reason' in stored) return stored
  const mine = stored.value.filter((item) => item.to === actor)
  if (params.name === 'list_messages') return { value: mine }
  const args = input.output
  const parent = mine.find((item) => item.id === args.parent)
  const reply = params.name === 'reply'
  if (reply && !parent) return { reason: 'unauthorized' }
  const to = reply ? parent.from : args.to
  if (to === actor) return { reason: 'unauthorized' }
  const header = {
    id: randomUUID(),
    from: actor,
    to,
    kind: reply ? 'result' : 'assignment',
    parent: reply ? parent.id : null
  }
  const text = ['---', JSON.stringify(header), '---', reply ? args.body : args.goal].join('\n')
  await writeFile(join(root, header.id + '.md'), text, { flag: 'wx' })
  return { value: header.id }
}

async function serve(root, actor) {
  const server = new Server({ name: 'inbox-probe', version: '1' }, { capabilities: { tools: {} } })
  server.setRequestHandler(ListToolsRequestSchema, () => ({ tools: tools() }))
  server.setRequestHandler(CallToolRequestSchema, async ({ params }) => {
    const result = await execute(root, actor, params).catch(() => ({ reason: 'unavailable' }))
    return {
      structuredContent: result,
      isError: 'reason' in result,
      content: [{ type: 'text', text: result.reason ?? 'OK' }]
    }
  })
  await server.connect(new StdioServerTransport())
}

// Statische Rollen sind nur die Ersatzfreigaben des Prüfstands. Im Produkt bindet der Koordinator sie.
async function connect(t, root, actor, name) {
  const client = new Client({ name, version: '1' })
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [fileURLToPath(import.meta.url), 'serve', root, actor],
    env: {}
  })
  await client.connect(transport)
  t.after(() => client.close())
  assert.deepEqual(
    (await client.listTools()).tools.map((x) => x.name),
    Object.keys(schemas)
  )
  return {
    stop: () => client.close(),
    async call(name, args = {}) {
      const result = await client.callTool({ name, arguments: args })
      const response = v.safeParse(
        v.union([
          v.strictObject({ value: name === 'list_messages' ? v.array(message) : id }),
          v.strictObject({ reason: v.picklist(['invalid_input', 'unauthorized', 'unavailable']) })
        ]),
        result.structuredContent
      )
      assert(response.success)
      return response.output
    }
  }
}

async function run(t) {
  const root = await mkdtemp(join(tmpdir(), 'inbox26-'))
  try {
    const a = await connect(t, root, build, 'Ersatz-A')
    const b = await connect(t, root, review, 'Ersatz-B')
    const goal = 'Bitte prüfe die Migration.\nPrüfe auch den Abbruch.'
    const task = await a.call('delegate', { to: review, goal })
    assert.deepEqual(await a.call('list_messages'), { value: [] })
    assert.deepEqual(await a.call('reply', { parent: task.value, body: 'X' }), { reason: 'unauthorized' })
    await a.stop()
    assert.deepEqual(await b.call('list_messages'), {
      value: [{ id: task.value, from: build, to: review, kind: 'assignment', parent: null, body: goal }]
    })
    const body = 'Der Abbruch lässt die ursprüngliche Datei unverändert.'
    const answer = await b.call('reply', { parent: task.value, body })
    await b.stop()
    const replacement = await connect(t, root, build, 'Ersatz-C')
    const expected = {
      value: [{ id: answer.value, from: review, to: build, kind: 'result', parent: task.value, body }]
    }
    assert.deepEqual(await replacement.call('list_messages'), expected)
    assert.deepEqual(await replacement.call('list_messages'), expected)
    await replacement.stop()
    assert.equal((await readdir(root)).length, 2)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
}

if (process.argv[2] === 'serve') await serve(process.argv[3], process.argv[4])
else
  test(
    'Zwei unabhängige MCP-Clients tauschen Auftrag und Ergebnis über persönliche Postfächer aus',
    { timeout: 45000 },
    run
  )
