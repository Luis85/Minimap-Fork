/**
 * Ströme über die echte Verbindung (agenten-zugriff/38): Tor, Tür und Adapter zusammen, mit Pipe oder Socket. Ein Strom
 * neben einem Aufruf, Abbestellen mit `cancel`, das Ende der Verbindung und ein Leser, der nicht nachkommt.
 */
import { mkdtemp, rm } from 'node:fs/promises'
import { connect } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { agentDoorClient } from '@src/main/adapters/agent-api-door/client'
import { agentDoorHost } from '@src/main/adapters/agent-api-door/host'
import { callerScope, createAgentApiGate, createAgentDoor } from '@src/main/agent-api'
import type { AgentDoorAnswer, AgentDoorListener } from '@src/main/ports/agent-api-door'
import type { PlatformId } from '@src/main/ports/host-platform'
import { AGENT_API_VERSION } from '@src/shared/agent-api/define-operation'
import { counterStream } from '@tests/fakes/agent-stream'
import { codex, echo, follow } from '@tests/support/agent-api-example'

const system: PlatformId = process.platform === 'win32' ? 'win32' : process.platform === 'darwin' ? 'darwin' : 'linux'
let root: string
const listeners: AgentDoorListener[] = []

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'agent-door-'))
})

afterEach(async () => {
  for (const listener of listeners.splice(0)) listener.dispose()
  await rm(root, { recursive: true, force: true })
})

async function openDoor(answer: AgentDoorAnswer) {
  const listener = await agentDoorHost({ file: join(root, 'door.json'), system }).open(answer)
  if ('reason' in listener) throw new Error('Tür nicht offen')
  listeners.push(listener)
  return listener
}

/** Die echte Tür vor einem Tor mit einem Strom und einem Aufruf; jeder Zugriff gilt. */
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

describe('Ströme an der lokalen Tür', () => {
  it('ein Strom läuft neben einem Aufruf auf derselben Verbindung, und cancel bestellt ihn ab', async () => {
    const { door, source } = follower()
    const listener = await openDoor(door)
    const request = (id: number, operation: string, input: object) =>
      JSON.stringify({ apiVersion: AGENT_API_VERSION, id, operation, input }) + '\n'
    const socket = connect(listener.address)
    const replies: { id: number; result?: { ended?: boolean } }[] = []
    let buffer = ''
    socket.setEncoding('utf8')
    socket.on('data', (chunk: string) => {
      buffer += chunk
      const whole = buffer.split('\n')
      buffer = whole.pop() ?? ''
      replies.push(...whole.map((line) => JSON.parse(line) as (typeof replies)[number]))
    })
    socket.write(request(7, 'demo.follow', {}))
    await vi.waitFor(() => expect(replies).toMatchObject([{ id: 7, result: { seq: 0, snapshot: { count: 0 } } }]))
    socket.write(request(8, 'demo.echo', { text: 'hi' }))
    await vi.waitFor(() => expect(replies[1]).toMatchObject({ id: 8, result: { said: 'hi' } }))
    source.add(3)
    await vi.waitFor(() => expect(replies[2]).toMatchObject({ id: 7, result: { seq: 1, change: { added: 3 } } }))
    expect(source.subscribers()).toBe(1)
    socket.write('{"cancel":7}\n')
    await vi.waitFor(() => expect(replies[3]).toMatchObject({ id: 7, result: { ended: true } }))
    source.add(1)
    expect(source.subscribers()).toBe(0)
    // Die id ist wieder frei; das Ende der Verbindung meldet auch den neuen Abonnenten ab.
    socket.write(request(7, 'demo.follow', {}))
    await vi.waitFor(() => expect(replies[4]).toMatchObject({ id: 7, result: { snapshot: { count: 4 } } }))
    socket.destroy()
    await vi.waitFor(() => expect(source.subscribers()).toBe(0))
    expect(replies).toHaveLength(5)
  })

  it('ein Client, der nicht liest, bekommt danach missed statt einer Lücke, und die Frist für eine Antwort trennt ihn nicht', async () => {
    const { door, source } = follower()
    const listener = await openDoor(door)
    const client = agentDoorClient({ address: listener.address, answerWithinMs: 200 })
    const frame = { apiVersion: AGENT_API_VERSION, operation: 'demo.follow', input: {} }
    const stream = client.subscribe(frame)[Symbol.asyncIterator]()
    await stream.next()
    // Der Leser holt nichts, die Quelle schreibt weit mehr, als Socket und Puffer fassen.
    const note = 'x'.repeat(100_000)
    for (let step = 0; step < 100; step += 1) {
      source.add(1, note)
      if (step % 10 === 0) await new Promise((resolve) => setTimeout(resolve, 30))
    }
    let count = 0
    let missed = 0
    while (count < 100) {
      const { value } = (await stream.next()) as { value: { reply: { result: Record<string, never> } } }
      const { result } = value.reply as { result: { missed?: true; snapshot?: { count: number } } }
      if (result.missed) missed += 1
      count = result.snapshot ? result.snapshot.count : count + 1
    }
    // Stand und Änderungen ergeben zusammen genau, was die Quelle zählte.
    expect(count).toBe(100)
    expect(missed).toBeGreaterThan(0)
    await stream.return?.()
    await vi.waitFor(() => expect(source.subscribers()).toBe(0))
  })
})
