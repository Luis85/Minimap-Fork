/** Die Roadmap über HTTPS und das echte Gerätetor, mit einem Projekt ohne Git und ohne GitHub-Dienst. */
import { expect, it, onTestFinished } from 'vitest'
import { createAgentApiGate } from '@src/main/agent-api'
import { roadmapHandlers } from '@src/main/agent-api/roadmap/handlers'
import { roadmapRead } from '@src/shared/agent-api/operations/read-the-roadmap'
import { remoteItems } from '@src/shared/remote'
import { boardOver, servicesWith } from '@tests/fakes/agent-board'
import { memoryFiles } from '@tests/fakes/memory-files'
import { deviceStock } from '@tests/support/device-stock'
import { ROADMAP_PROJECT } from '@tests/support/roadmap-project'
import { pairedDevice } from '../adapters/remote-control/paired-device'
import { shared } from './computer'

async function phone(given: Record<string, string>) {
  const files = memoryFiles(given)
  const before = new Map(files.contents())
  const stock = deviceStock()
  const gate = createAgentApiGate({
    devices: stock.devices,
    operations: [roadmapRead],
    handlers: roadmapHandlers({ files, services: servicesWith(boardOver(files)) }),
    access: {
      check: () => {
        throw Error('Ein Gerät fragt keine Agentenrechte.')
      }
    }
  })
  const { chat } = await shared({ stock, sources: { deviceGate: gate.forDevice } })
  const project = chat.projects.list()[0]!.id
  const cleanups: (() => unknown)[] = []
  onTestFinished(async () => {
    for (const cleanup of cleanups.reverse()) await cleanup()
    expect(files.contents()).toEqual(before)
  })
  const { call } = await pairedDevice(chat, cleanups, { control: false, start: false })
  return { call, path: remoteItems.roadmap + project }
}

it('liest als gekoppeltes Gerät die Roadmap nur unter einer offenen Projektkennung', async () => {
  const { call, path } = await phone(ROADMAP_PROJECT)
  const { status, data } = await call(path)
  expect(status).toBe(200)
  expect(JSON.parse(data)).toMatchObject({
    sections: [{ horizon: 'now', undertakings: [{ title: 'Erstes Release' }] }, {}, {}, {}]
  })
  expect((await call(remoteItems.roadmap + crypto.randomUUID())).status).toBe(404)
  expect((await call(remoteItems.roadmap + 'docs/ueberblick/roadmap.md')).status).toBe(400)
  expect((await call(path, {})).status).toBe(404)
})

it.each([
  ['roadmap-missing', {}],
  ['roadmap-unreadable', { 'docs/ueberblick/roadmap.md': 'kein\0Text' }]
] as const)('meldet %s ohne Dateidetails und schreibt nichts', async (reason, given) => {
  const { call, path } = await phone(given)
  expect(await call(path)).toEqual({ status: 200, data: JSON.stringify({ reason }) })
})
