/**
 * Der MessagePort-Adapter für den Erweiterungs-Host (architecture/115, ADR 0024).
 * Electron gibt es in Vitest nicht: `MessageChannelMain` vertritt ein
 * `MessageChannel` von Node (`channelMain`), den `utilityProcess` ein Ersatz
 * oder ein Worker-Thread, der abstürzt. Dass `MessagePortMain` und ein echter
 * `utilityProcess` sich ebenso verhalten (Nachricht vor dem Schließen kommt an,
 * Ende des Prozesses meldet `exit`), belegt erst der E2E-Test mit einer Probe-
 * Erweiterung, die abstürzt (erweiterungen/12).
 */
import { EventEmitter } from 'node:events'
import { Worker } from 'node:worker_threads'
import { afterEach, describe, expect, it, vi } from 'vitest'

const electron = vi.hoisted(() => ({ fork: vi.fn(() => ({ kind: 'utility' })) }))
vi.mock('electron', () => ({
  MessageChannelMain: class {
    readonly port1 = { side: 1 }
    readonly port2 = { side: 2 }
  },
  utilityProcess: { fork: electron.fork }
}))

import { PROTOCOL } from '@src/shared/contract/frames'
import { connectFrames } from '@src/shared/contract/frame-transport'
import { portStream } from '@src/shared/contract/message-port'
import { createRouter } from '@src/main/ipc/router'
import type { RouterIpc } from '@src/main/ports/app-shell'
import type { Connection } from '@src/main/ports/connection'
import {
  electronHostSpawn,
  extensionHostIpc,
  type HostChild,
  type HostSpawn
} from '@src/main/adapters/electron/extension-host-port'
import { connectionIpcConformance } from '@tests/connection-ipc/conformance'
import { channelMain, type NodePortMain } from '@tests/connection-ipc/node-port'
import { area, transportConformance, type TransportUnderTest } from '@tests/unit/shared/contract/transport-conformance'

const BUILD = 'build-1'
const boot = { host: { id: 'linux' }, language: 'de' } as const
const noWindows: RouterIpc<{ sender: Connection }> = {
  handle: () => {},
  removeHandler: () => {},
  on: () => {},
  removeListener: () => {}
}

/** Ein gestarteter Prozess, nachgebaut: Was er bekommt, liegt in `received`; `crash` beendet ihn. */
class FakeChild extends EventEmitter implements HostChild<NodePortMain> {
  readonly received: Array<{ message: unknown; transfer: NodePortMain[] }> = []
  readonly kill = vi.fn(() => true)
  postMessage(message: unknown, transfer: NodePortMain[]): void {
    this.received.push({ message, transfer })
  }
  crash(): void {
    this.emit('exit', 1)
  }
}

const opened: NodePortMain[] = []
afterEach(() => {
  for (const port of opened.splice(0)) port.close()
})

function fakeSpawn() {
  const children: FakeChild[] = []
  const spawn: HostSpawn<NodePortMain> = {
    channel() {
      const pair = channelMain()
      opened.push(pair.port1, pair.port2)
      return pair
    },
    fork() {
      const child = new FakeChild()
      children.push(child)
      return child
    }
  }
  /** Die Seite des Kanalpaars, die der zuletzt gestartete Prozess bekommen hat. */
  const childPort = (): NodePortMain => {
    const port = children.at(-1)?.received[0]?.transfer[0]
    if (!port) throw new Error('kein Port übergeben')
    return port
  }
  return { spawn, children, childPort }
}

/** Server und Client über den Adapter: `start`, dann der Port des Prozesses als Strom des Clients. */
function served() {
  const { spawn, childPort } = fakeSpawn()
  const ipc = extensionHostIpc(spawn)
  return {
    ipc,
    open() {
      ipc.start(BUILD)
      return portStream(childPort())
    }
  }
}

connectionIpcConformance('MessagePort zum Erweiterungs-Host', served)

/** Der echte Router hinter dem Adapter, davor die Clientseite (`connectFrames`) über den Port des Prozesses. */
async function overPort(): Promise<TransportUnderTest> {
  const { spawn, childPort } = fakeSpawn()
  const ipc = extensionHostIpc(spawn)
  const router = createRouter(noWindows, () => false, vi.fn())
  let host: Connection | undefined
  router.serve(ipc, { build: BUILD, boot, scopes: { endScopeOf: () => {} }, opened: (c) => void (host = c) })
  ipc.start(BUILD)
  const connected = await connectFrames(portStream(childPort()), { build: BUILD })
  if ('reason' in connected) throw new Error(connected.reason)
  const forHost = { clients: ['window', 'extension-host'] } as const
  return {
    transport: connected.transport,
    handle(channel, handler) {
      if (channel === area.ask.channel) router.handle({ ...area.ask, ...forHost }, (input) => String(handler(input)))
      else router.on({ ...area.note, ...forHost }, (input) => void handler(input))
    },
    emit: (channel, value) => host?.send(channel, value)
  }
}

transportConformance('MessagePort zum Erweiterungs-Host, echter Router', overPort)

/** Ein Router, der den Adapter liest, und was er von Verbindungen sieht. */
function serving(spawn: HostSpawn<NodePortMain>) {
  const ipc = extensionHostIpc(spawn)
  const endScopeOf = vi.fn<(connection: Pick<Connection, 'id'>) => void>()
  const connections: Connection[] = []
  createRouter(noWindows, () => false, vi.fn()).serve(ipc, {
    build: BUILD,
    boot,
    scopes: { endScopeOf },
    opened: (connection) => void connections.push(connection)
  })
  return { ipc, endScopeOf, connections }
}

describe('MessagePort-Adapter für den Erweiterungs-Host', () => {
  it('gibt die eine Seite des Kanalpaars nur dem Prozess, den start selbst gestartet hat, mit dem Build', () => {
    const { spawn, children } = fakeSpawn()
    const announced = vi.fn()
    const ipc = extensionHostIpc(spawn)
    ipc.onConnection(announced)

    ipc.start(BUILD)
    ipc.start(BUILD)

    expect(children).toHaveLength(2)
    for (const child of children) {
      expect(child.received).toHaveLength(1)
      expect(child.received[0]?.message).toEqual({ build: BUILD })
      expect(child.received[0]?.transfer).toHaveLength(1)
    }
    expect(children[0]?.received[0]?.transfer[0]).not.toBe(children[1]?.received[0]?.transfer[0])
    expect(announced).toHaveBeenCalledTimes(2)
    expect(announced.mock.calls[0]?.[0]).toMatchObject({ kind: 'extension-host' })
  })

  it('stürzt der Prozess ab, endet die Verbindung und ihr Bereich, auch wenn der Port nichts meldet', async () => {
    const { spawn, children, childPort } = fakeSpawn()
    const { ipc, endScopeOf, connections } = serving(spawn)
    ipc.start(BUILD)
    const connected = await connectFrames(portStream(childPort()), { build: BUILD })
    expect('reason' in connected).toBe(false)

    children[0]?.crash()

    await vi.waitFor(() => expect(endScopeOf).toHaveBeenCalledWith(connections[0]))
    expect(connections[0]?.isClosed()).toBe(true)
  })

  it('schließt der Port, endet die Verbindung und ihr Bereich', async () => {
    const { spawn, childPort } = fakeSpawn()
    const { ipc, endScopeOf, connections } = serving(spawn)
    ipc.start(BUILD)
    const connected = await connectFrames(portStream(childPort()), { build: BUILD })
    expect('reason' in connected).toBe(false)

    childPort().close()

    await vi.waitFor(() => expect(endScopeOf).toHaveBeenCalledWith(connections[0]))
  })

  it('der Abbau von start schließt die Verbindung und beendet den Prozess', async () => {
    const { spawn, children, childPort } = fakeSpawn()
    const { ipc, endScopeOf } = serving(spawn)
    const running = ipc.start(BUILD)
    const client = await connectFrames(portStream(childPort()), { build: BUILD })
    expect('reason' in client).toBe(false)

    running.dispose()

    await vi.waitFor(() => expect(endScopeOf).toHaveBeenCalledTimes(1))
    expect(children[0]?.kill).toHaveBeenCalled()
  })

  it('ein Worker-Thread, der nach dem welcome abstürzt, beendet die Verbindung und ihren Bereich', async () => {
    // Der Thread grüßt mit dem Build aus der Übergabe und wirft beim welcome: wie ein Host-Prozess, der abstürzt.
    const code = `
      const { parentPort } = require('node:worker_threads')
      parentPort.once('message', ({ message, port }) => {
        port.on('message', (data) => {
          if (data && data.frame && data.frame.type === 'welcome') throw new Error('Absturz')
        })
        port.postMessage({ frame: { type: 'hello', protocol: ${PROTOCOL}, build: message.build } })
      })`
    const workers: Worker[] = []
    const spawn: HostSpawn<NodePortMain> = {
      channel: channelMain,
      fork() {
        const worker = new Worker(code, { eval: true })
        worker.on('error', () => {})
        workers.push(worker)
        return {
          postMessage: (message, [port]) => {
            if (!port) return
            const { raw } = port
            worker.postMessage({ message, port: raw }, [raw])
          },
          once: (event, listener) => worker.once(event, listener),
          kill: () => {
            void worker.terminate()
            return true
          }
        }
      }
    }
    const { ipc, endScopeOf, connections } = serving(spawn)
    const exited = new Promise<number>((resolve) => {
      ipc.start(BUILD)
      workers[0]?.once('exit', resolve)
    })

    expect(await exited).toBe(1)
    await vi.waitFor(() => expect(endScopeOf).toHaveBeenCalledTimes(1))
    expect(connections).toHaveLength(1)
    expect(endScopeOf).toHaveBeenCalledWith(connections[0])
    expect(connections[0]?.isClosed()).toBe(true)
  })

  it('Electron: ein Kanalpaar aus MessageChannelMain und ein utilityProcess mit dem Einstieg des Hosts', () => {
    const spawn = electronHostSpawn('/app/out/main/extension-host.js')

    expect(spawn.channel()).toMatchObject({ port1: { side: 1 }, port2: { side: 2 } })
    expect(spawn.fork()).toEqual({ kind: 'utility' })
    expect(electron.fork).toHaveBeenCalledWith('/app/out/main/extension-host.js', [], {
      serviceName: 'Minimap Extension Host'
    })
  })
})
