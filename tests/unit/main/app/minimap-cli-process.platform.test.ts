/**
 * Die CLI `minimap` als echter Prozess an einer echten Tür (agenten-zugriff/38, STROM-1, STROM-2): der gebündelte
 * Einstieg aus `scripts/package/`, nur mit `demo.follow` und `demo.echo` im Katalog. Strg+C beendet einen Strom auch
 * dann, wenn niemand seine Ausgabe liest; was der Leser noch abholt, kommt ganz an.
 */
import { spawn, type ChildProcessByStdio } from 'node:child_process'
import { once } from 'node:events'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Readable, Writable } from 'node:stream'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { agentDoorHost } from '@src/main/adapters/agent-api-door/host'
import { callerScope, createAgentApiGate, createAgentDoor } from '@src/main/agent-api'
import type { AgentDoorAnswer, AgentDoorListener } from '@src/main/ports/agent-api-door'
import type { PlatformId } from '@src/main/ports/host-platform'
import { AGENT_API_VERSION } from '@src/shared/agent-api/define-operation'
import { counterStream } from '@tests/fakes/agent-stream'
import { codex, echo, follow } from '@tests/support/agent-api-example'
import { bundleExampleCli } from '@tests/support/minimap-cli-program'

const system: PlatformId = process.platform === 'win32' ? 'win32' : process.platform === 'darwin' ? 'darwin' : 'linux'
type Child = ChildProcessByStdio<Writable, Readable, Readable>
let root: string
let program: string
let preload: string
const children: Child[] = []
const listeners: AgentDoorListener[] = []

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'minimap-cli-'))
  program = join(root, 'minimap.cjs')
  await bundleExampleCli(program)
  // Windows beendet ein Kind bei jedem Signal hart; dort löst eine Zeile auf stdin aus, was Strg+C im Prozess auslöst.
  preload = join(root, 'strg-c.cjs')
  await writeFile(preload, "process.stdin.on('data', () => process.emit('SIGINT')).unref()\n")
}, 60_000)

afterEach(() => {
  for (const child of children.splice(0)) child.kill('SIGKILL')
  for (const listener of listeners.splice(0)) listener.dispose()
})

afterAll(() => rm(root, { recursive: true, force: true }))

/** Startet das Programm an einer eigenen Tür. Seine Ausgabe liest niemand, bis der Test es tut. */
async function cli(answer: AgentDoorAnswer, argv: string[]) {
  const listener = await agentDoorHost({ file: join(root, 'door.json'), system }).open(answer)
  if ('reason' in listener) throw new Error('Tür nicht offen')
  listeners.push(listener)
  const env = { ...process.env, MINIMAP_AGENT_DOOR: listener.address }
  const args = [...(system === 'win32' ? ['-r', preload] : []), program, ...argv]
  const child: Child = spawn(process.execPath, args, { env, cwd: root, stdio: ['pipe', 'pipe', 'pipe'] })
  children.push(child)
  const exited = once(child, 'exit').then(([code, signal]) => ({ code: code as unknown, signal: signal as unknown }))
  const interrupt = () => (system === 'win32' ? child.stdin.write('x') : child.kill('SIGINT'))
  return { child, exited, interrupt }
}

/** Die Tür vor einem Tor mit dem Zähler. */
function follower() {
  const source = counterStream()
  const granted = () => ({ ok: true, level: 'see' }) as const
  const gate = createAgentApiGate({
    operations: [echo, follow] as const,
    handlers: {
      'demo.echo': { scope: callerScope, run: async ({ input }) => ({ ok: true, value: { said: input.text } }) },
      'demo.follow': { scope: callerScope, open: async () => source }
    },
    access: { check: granted, peek: granted, onChange: () => ({ dispose() {} }) }
  })
  return { door: createAgentDoor({ gate, callerOf: () => codex }), source }
}

/** Beginnt zu lesen; ergibt, was bisher ankam. */
function reading(output: Readable) {
  const chunks: Buffer[] = []
  output.on('data', (chunk: Buffer) => void chunks.push(chunk))
  return () => Buffer.concat(chunks)
}
/** Die Folgenummern der Zeilen. */
const parsedLines = (text: string) =>
  text
    .split('\n')
    .filter(Boolean)
    .map((line) => (JSON.parse(line) as { result: { seq: number } }).result.seq)

const later = (ms: number) => new Promise((done) => setTimeout(done, ms))
const subscribed = (source: ReturnType<typeof counterStream>) =>
  vi.waitFor(() => expect(source.subscribers()).toBe(1), { timeout: 10_000 })

describe('minimap als Prozess mit einem Strom', { timeout: 30_000 }, () => {
  it('Strg+C beendet ihn mit 0, auch wenn niemand die volle Pipe liest', async () => {
    const { door, source } = follower()
    const { exited, interrupt } = await cli(door, ['demo', 'follow', '--json'])
    await subscribed(source)
    for (let step = 0; step < 5; step += 1) source.add(1, 'x'.repeat(200_000))
    // So lange, bis die Pipe voll ist und ein Schreibvorgang offen bleibt.
    await later(500)
    const asked = Date.now()
    interrupt()
    expect(await Promise.race([exited, later(5_000)])).toEqual({ code: 0, signal: null })
    expect(Date.now() - asked).toBeLessThan(3_000)
    await vi.waitFor(() => expect(source.subscribers()).toBe(0))
  })

  it('holt der Leser gleich nach Strg+C ab, kommt die angefangene Zeile noch ganz an', async () => {
    const { door, source } = follower()
    const { child, exited, interrupt } = await cli(door, ['demo', 'follow', '--json'])
    await subscribed(source)
    source.add(1, 'x'.repeat(900_000))
    await later(500)
    interrupt()
    await later(100)
    const read = reading(child.stdout)
    expect(await exited).toEqual({ code: 0, signal: null })
    await vi.waitFor(() => expect(child.stdout.readableEnded).toBe(true))
    expect(read().toString().endsWith('\n')).toBe(true)
    expect(parsedLines(read().toString())).toEqual([0, 1])
  })

  it('bei freier Pipe gehen mit Strg+C keine geschriebenen Zeilen verloren', async () => {
    const { door, source } = follower()
    const { child, exited, interrupt } = await cli(door, ['demo', 'follow', '--json'])
    const read = reading(child.stdout)
    await subscribed(source)
    await vi.waitFor(() => expect(read().toString()).toContain('\n'), { timeout: 10_000 })
    for (let step = 0; step < 50; step += 1) source.add(1, 'x'.repeat(1_000))
    await vi.waitFor(() => expect(parsedLines(read().toString()).at(-1)).toBe(50), { timeout: 10_000 })
    interrupt()
    expect(await exited).toEqual({ code: 0, signal: null })
    expect(parsedLines(read().toString())).toEqual(Array.from({ length: 51 }, (_, seq) => seq))
  })

  it('geht der Leser, merkt es das Programm an der nächsten Zeile, bestellt ab und endet mit 0 (STROM-2)', async () => {
    const { door, source } = follower()
    const { child, exited } = await cli(door, ['demo', 'follow', '--json'])
    await once(child.stdout, 'data')
    child.stdout.destroy()
    // Solange der Strom schweigt, weiß es niemand: Der Abonnent bleibt.
    await later(200)
    expect(source.subscribers()).toBe(1)
    source.add(1)
    expect(await exited).toEqual({ code: 0, signal: null })
    await vi.waitFor(() => expect(source.subscribers()).toBe(0))
  })
})

describe('minimap als Prozess mit einem gewöhnlichen Aufruf', { timeout: 30_000 }, () => {
  it('ein Leser, der spät beginnt, bekommt Hülle und Bild ganz', async () => {
    const image = Buffer.alloc(3_000_000, 'minimap')
    const reply = {
      apiVersion: AGENT_API_VERSION,
      ok: true,
      result: { said: 'x'.repeat(1_000_000) },
      images: [{ mimeType: 'image/png', data: image.toString('base64') }]
    }
    for (const argv of [
      ['demo', 'echo', '--text', 'hi', '--json'],
      ['view', 'capture', '--out', '-']
    ]) {
      const { child, exited } = await cli(async () => reply, argv)
      await later(700)
      const read = reading(child.stdout)
      child.stderr.resume()
      expect(await exited).toEqual({ code: 0, signal: null })
      await vi.waitFor(() => expect(child.stdout.readableEnded).toBe(true))
      if (argv.includes('--json')) expect(JSON.parse(read().toString())).toMatchObject({ result: reply.result })
      else expect(read().equals(image)).toBe(true)
    }
  })
})
