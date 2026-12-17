/**
 * Der Transport über Rahmen (architecture/114): die Clientseite in
 * `src/shared/contract/frame-transport.ts`. Er besteht die Konformitätssuite
 * der Transporte, hinter ihm der echte Router über den Ersatz im Speicher
 * (`tests/fakes/connection-ipc.ts`). Dazu, was nur ihn betrifft: das `hello`,
 * ein Kern, der ablehnt, und eine Verbindung, die schließt.
 */
import { describe, expect, it, vi } from 'vitest'
import { connectFrames } from '@src/shared/contract/frame-transport'
import { PROTOCOL, type FrameStream } from '@src/shared/contract/frames'
import { remoteFailure } from '@src/shared/failure'
import { createRouter } from '@src/main/ipc/router'
import type { RouterIpc } from '@src/main/ports/app-shell'
import type { Connection } from '@src/main/ports/connection'
import { fakeConnectionIpc, framePair } from '@tests/fakes/connection-ipc'
import { area, transportConformance, type TransportUnderTest } from './transport-conformance'

const BUILD = 'build-1'
const boot = { host: { id: 'linux' }, language: 'en' } as const
const noWindows: RouterIpc<{ sender: Connection }> = {
  handle: () => {},
  removeHandler: () => {},
  on: () => {},
  removeListener: () => {}
}
const forHost = { clients: ['window', 'extension-host'] } as const

/** Der echte Router hinter dem Ersatz im Speicher, mit dem Transport des Clients davor. */
async function overFrames(): Promise<TransportUnderTest> {
  const router = createRouter(noWindows, () => false, vi.fn())
  const served = fakeConnectionIpc('extension-host')
  let host: Connection | undefined
  router.serve(served.ipc, { build: BUILD, boot, scopes: { endScopeOf: () => {} }, opened: (c) => void (host = c) })
  const connected = await connectFrames(served.open(), { build: BUILD })
  if ('reason' in connected) throw new Error(connected.reason)
  return {
    transport: connected.transport,
    handle(channel, handler) {
      if (channel === area.ask.channel) router.handle({ ...area.ask, ...forHost }, (input) => String(handler(input)))
      else router.on({ ...area.note, ...forHost }, (input) => void handler(input))
    },
    emit: (channel, value) => host?.send(channel, value)
  }
}

transportConformance('über Rahmen, echter Router im Speicher', overFrames)

/** Ein Kern zum Mitlesen: Was der Client schickt, und wie man ihm antwortet. */
function scripted() {
  const [client, core] = framePair()
  const sent: unknown[] = []
  const closed = vi.fn()
  core.receive({ frame: (value) => void sent.push(value), closed })
  return { client: client as FrameStream<unknown>, core, sent, closed }
}

describe('Transport über Rahmen', () => {
  it('schickt zuerst das hello mit Fassung und Build und liest Kennung und Stand aus dem welcome', async () => {
    const { client, core, sent } = scripted()

    const pending = connectFrames(client, { build: BUILD })
    await vi.waitFor(() => expect(sent).toHaveLength(1))
    core.post({ type: 'welcome', connection: 'extension-host-1', boot })
    const connected = await pending

    expect(sent[0]).toEqual({ type: 'hello', protocol: PROTOCOL, build: BUILD })
    expect('reason' in connected).toBe(false)
    if ('reason' in connected) return
    expect(connected.connection).toBe('extension-host-1')
    expect(connected.transport.boot).toEqual(boot)
  })

  it('lehnt der Kern ab, kommt sein Grund zurück', async () => {
    const router = createRouter(noWindows, () => false, vi.fn())
    const served = fakeConnectionIpc('extension-host')
    router.serve(served.ipc, { build: BUILD, boot, scopes: { endScopeOf: () => {} } })

    await expect(connectFrames(served.open(), { build: 'build-2' })).resolves.toEqual({ reason: 'build-mismatch' })
  })

  it('ein Rahmen des Kerns, der nicht passt, schließt mit invalid-frame', async () => {
    const { client, core } = scripted()

    const pending = connectFrames(client, { build: BUILD })
    core.post({ type: 'res', id: 'eins' })

    await expect(pending).resolves.toEqual({ reason: 'invalid-frame' })
  })

  it('schließt die Verbindung, lehnen offene und spätere Anfragen mit unexpected ab', async () => {
    const { client, core, sent } = scripted()
    const pending = connectFrames(client, { build: BUILD })
    core.post({ type: 'welcome', connection: 'extension-host-1', boot })
    const connected = await pending
    if ('reason' in connected) throw new Error(connected.reason)

    const open = connected.transport.invoke('t.ask', 1).catch((error: unknown) => error)
    await vi.waitFor(() => expect(sent).toHaveLength(2))
    core.close('closed')

    expect(remoteFailure(await open)?.kind).toBe('unexpected')
    const later: unknown = await connected.transport.invoke('t.ask', 2).catch((error: unknown) => error)
    expect(remoteFailure(later)?.kind).toBe('unexpected')
    connected.transport.send('t.note', 3)
    expect(sent).toHaveLength(2)
  })

  it('close schließt die Verbindung von der Seite des Clients', async () => {
    const { client, core, closed } = scripted()
    const pending = connectFrames(client, { build: BUILD })
    core.post({ type: 'welcome', connection: 'extension-host-1', boot })
    const connected = await pending
    if ('reason' in connected) throw new Error(connected.reason)

    connected.close()

    await vi.waitFor(() => expect(closed).toHaveBeenCalledWith('closed'))
  })
})
