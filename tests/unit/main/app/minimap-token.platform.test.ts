/**
 * Der Rahmen `token` an echten Zugängen (agenten-zugriff/35, Kriterien 4, 5 und 9): echte Verwaltung, echte Pipe oder
 * echter Socket mit seiner Datei, dazu der Server `minimap` über HTTP und stdio. Nur die lokale Tür nimmt ihn an.
 */
import { mkdtemp, readFile, realpath, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PassThrough } from 'node:stream'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { agentDoorClient } from '@src/main/adapters/agent-api-door/client'
import { agentDoorHost } from '@src/main/adapters/agent-api-door/host'
import { runAgentApiStdio } from '@src/main/adapters/agent-api-stdio/serve'
import { nodeMcpHttpHost } from '@src/main/adapters/mcp-http/http-host'
import {
  callerOfTokens,
  callerScope,
  createAccessRegister,
  createAgentApiGate,
  createAgentDoor,
  createCallerOf,
  createClientTokens,
  createSessionTokens,
  createTokenDesk,
  minimapMcpServer
} from '@src/main/agent-api'
import { runMinimapCli } from '@src/main/app/minimap-cli'
import type { PlatformId } from '@src/main/ports/host-platform'
import { CLIENT_TOKEN_HEADER, CLIENT_TOKEN_PATTERN } from '@src/shared/agent-api/caller-tokens'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import { memoryClientTokenFile } from '@tests/fakes/client-tokens'
import { recordingEvents } from '@tests/fakes/event-sink'
import { echo } from '@tests/support/agent-api-example'

const system: PlatformId = process.platform === 'win32' ? 'win32' : process.platform === 'darwin' ? 'darwin' : 'linux'
let root: AbsolutePath
const ending: (() => unknown)[] = []

beforeEach(async () => {
  root = absolutePath(await realpath(await mkdtemp(join(tmpdir(), 'minimap-token-'))))
})
afterEach(async () => {
  for (const end of ending.splice(0).toReversed()) await end()
  await rm(root, { recursive: true, force: true })
})

/** Tor, Register, Bestand und Verwaltung hinter einer echten Tür; ein Client darf dort schon steuern. */
async function setup() {
  const register = createAccessRegister({
    now: () => 1_000,
    timer: () => ({ dispose() {} }),
    events: recordingEvents(),
    platform: 'posix',
    preGranted: () => ({})
  })
  const file = memoryClientTokenFile()
  const clients = createClientTokens({ file, endAllOf: (holder) => register.endAllOf(holder), now: () => 1_000 })
  const loaded = clients.load().then((read) => !('reason' in read))
  await loaded
  const sessions = createSessionTokens()
  const gate = createAgentApiGate({
    operations: [echo],
    handlers: { 'demo.echo': { scope: callerScope, run: async () => ({ ok: true, value: { said: '' } }) } },
    access: register
  })
  const known = { sessions, clients }
  const tokens = createTokenDesk({ clients, register, loaded, folderOf: async () => root, serverOn: () => true })
  const doorFile = join(root, 'agent-api', 'door.json')
  const door = createAgentDoor({ gate, callerOf: (presented) => callerOfTokens(known, presented, 'cli'), tokens })
  const listener = await agentDoorHost({ file: doorFile, system }).open(door)
  if ('reason' in listener) throw new Error('Tür nicht offen')
  ending.push(() => listener.dispose())
  const made = await clients.create('Erstes', root)
  if ('reason' in made) throw new Error(made.reason)
  register.grant({ kind: 'client', clientId: made.entry.clientId }, root, 'control', 'app')
  return { clients, client: made.entry.clientId, doorFile, file, gate, known, register, token: made.token }
}

/** Alle Rahmen der Verwaltung, wie `minimap token` sie schickt. */
const framesFor = (client: string) =>
  [{ create: { name: 'Zweites', folder: root } }, { list: {} }, { revoke: { client } }, { grant: { client } }].map(
    (token) => ({ apiVersion: '1.0', token })
  )

it('über HTTP und stdio tut derselbe Rahmen nichts, auch nicht für einen Client mit „Steuern“ (Kriterium 4)', async () => {
  const { client, clients, doorFile, file, gate, known, register, token } = await setup()
  const before = [file.written(), register.current(), clients.list()]
  const server = minimapMcpServer({ gate, callerOf: createCallerOf(known) })
  const bound = await nodeMcpHttpHost().listen(0, { admit: () => ({ server: 'minimap', handler: server }) })
  if ('reason' in bound) throw new Error(bound.reason)
  ending.push(() => bound.close())
  const post = async (body: unknown) => {
    const reply = await fetch(`http://127.0.0.1:${bound.port}/mcp/minimap`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'application/json, text/event-stream',
        authorization: 'Bearer t',
        'x-minimap-folder': root,
        [CLIENT_TOKEN_HEADER]: token
      },
      body: JSON.stringify(body)
    })
    return { status: reply.status, text: await reply.text() }
  }

  const stdin = new PassThrough()
  let said = ''
  const env = { MINIMAP_CLIENT_TOKEN: token }
  const stdio = runAgentApiStdio({
    ...{ env, cwd: root, stdin, door: agentDoorClient({ file: doorFile }) },
    write: (text) => void (said += text)
  })
  ending.push(() => (stdin.end(), stdio))

  for (const frame of framesFor(client)) {
    const reply = await post(frame)
    expect(reply.status).toBeGreaterThanOrEqual(400)
    expect(reply.text).not.toMatch(/mmc_|Erstes/)
    stdin.write(`${JSON.stringify(frame)}\n`)
    // Auch als Aufruf eines Werkzeugs bleibt er eine Operation, die es nicht gibt.
    const call = { method: 'tools/call', params: { name: 'token', arguments: frame }, jsonrpc: '2.0', id: 1 }
    stdin.write(`${JSON.stringify(call)}\n`)
  }
  // Vier Antworten auf die vier Aufrufe: Damit sind auch die Rahmen davor gelesen.
  await expect.poll(() => said.split('"unknown-operation"').length - 1).toBeGreaterThanOrEqual(4)
  expect(said).not.toMatch(/mmc_|Erstes/)
  expect([file.written(), register.current(), clients.list()]).toEqual(before)

  // Gegenprobe: An der Tür tut er etwas.
  const [create] = framesFor(client)
  expect(await agentDoorClient({ file: doorFile }).ask(create!)).toMatchObject({ reply: { ok: true } })
  expect(clients.list()).toHaveLength(2)
})

it('ein Rahmen mit „control“ direkt an der Tür: level-too-high, nichts angelegt oder erteilt (Kriterium 5)', async () => {
  const { client, clients, doorFile, file, register } = await setup()
  register.endAllOf({ kind: 'client', clientId: client })
  const before = [file.written(), register.current(), clients.list()]
  const ask = async (token: object) => agentDoorClient({ file: doorFile }).ask({ apiVersion: '1.0', token })
  for (const [level, reason] of [
    ['control', 'level-too-high'],
    ['view', 'invalid-input']
  ]) {
    const refused = { reply: { ok: false, reason } }
    expect(await ask({ create: { name: 'Zweites', folder: root, level } })).toMatchObject(refused)
    expect(await ask({ grant: { client, level } })).toMatchObject(refused)
  }
  expect([file.written(), register.current(), clients.list()]).toEqual(before)
})

it('die echte Datei der Tür nennt kein Token, auch nicht nach create, list und grant (Kriterium 9)', async () => {
  const { doorFile } = await setup()
  const door = agentDoorClient({ file: doorFile })
  const cli = (...argv: string[]) =>
    runMinimapCli({
      ...{
        argv: ['token', ...argv],
        env: { MINIMAP_LANGUAGE: 'de' },
        cwd: root,
        locale: 'de',
        interactive: true,
        door
      },
      serve: {
        linuxRoot: false,
        launcher: { launch: vi.fn() },
        door,
        signals: process,
        say: { out: () => {}, error: () => {} }
      }
    })
  const token = String((await cli('create', '--folder', '.', '--name', 'Skript')).stdout).trim()
  expect(token).toMatch(CLIENT_TOKEN_PATTERN)
  expect((await cli('list')).stdout).toContain('Skript')
  expect((await cli('grant', '--name', 'Skript')).exitCode).toBe(0)
  const text = await readFile(doorFile, 'utf8')
  expect(text).toContain('address')
  expect(text).not.toContain('mmc_')
  expect(text).not.toContain(token.slice('mmc_'.length))
})
