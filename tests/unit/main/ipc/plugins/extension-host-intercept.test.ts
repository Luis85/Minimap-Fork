/**
 * Eingreifer der Nutzer-Erweiterungen in der Aufsicht des Erweiterungs-Hosts (architecture/136): je laufender
 * Instanz und Ebene aus `intercepts` ihres Manifests einer, in der Folge des Hosts. Die Frage geht als
 * `extension-host.intercept` an den Host, die Antwort kommt mit `reply`; bleibt sie 5 s aus, endet der Host oder
 * kommt ein Fehler, ist das ein Ausfall dieses Eingreifers, nicht der App.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { extensionHost as contract } from '@src/shared/contract/extension-host'
import { INTERCEPT_MS, type TaskStep } from '@src/shared/extension-api/intercept'
import type { MainPart } from '@src/main/ipc/plugins/user-extensions'
import { createExtensionHost } from '@src/main/ipc/plugins/extension-host'
import { createInterceptors } from '@src/main/workflows'
import { readManifest } from '@src/shared/extension-api/manifest'
import { fakeConnection } from '@tests/fakes/connection'
import { probeManifest } from '@tests/support/user-probe'

/** Ein Haupt-Teil mit gelesenem Manifest, wie die Aufsicht ihn bekommt (`readManifest`). */
const part = (key: string, intercepts: object): MainPart => {
  const read = readManifest(probeManifest(key, { intercepts }))
  if ('reason' in read) throw new Error(read.reason)
  return { key, id: key, manifest: read.manifest, code: `code ${key}` }
}

const step: TaskStep = {
  level: 'task',
  environment: '/a',
  workflow: 'w',
  version: '1',
  run: 'r',
  task: 't',
  kind: 'human',
  fields: {}
}

async function supervised(parts: MainPart[]) {
  const exits: Array<(code: number, stderr: string) => void> = []
  const host = createExtensionHost({
    start: () => ({ dispose: vi.fn(), onExit: (listener) => void exits.push(listener) }),
    parts: async () => parts,
    disabled: () => [],
    safeMode: false,
    notify: vi.fn(),
    log: { error: vi.fn(), info: vi.fn() }
  })
  await host.refresh()
  const connection = fakeConnection('extension-host:1', 'extension-host')
  host.opened(connection)
  const asked = () =>
    connection.send.mock.calls.filter(([channel]) => channel === contract.intercept.channel).map(([, value]) => value)
  return { host, asked, exit: () => exits.at(-1)?.(1, '') }
}

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('Eingreifer der Nutzer-Erweiterungen', () => {
  it('je Instanz und erklärter Ebene einer, nach den Kern-Erweiterungen', async () => {
    const { host } = await supervised([
      part('erste', { task: { reasons: ['a'] } }),
      part('ohne', {}),
      part('zweite', { run: { reasons: [] }, task: { reasons: ['b'] } })
    ])
    const interceptors = createInterceptors(() => host.interceptors())
    interceptors.add({ id: 'kern', level: 'task', reasons: [], handle: async () => ({ answer: { allow: true } }) }, 0)
    expect(interceptors.list('task').map(({ id, reasons }) => [id, reasons])).toEqual([
      ['kern', []],
      ['erste', ['a']],
      ['zweite', ['b']]
    ])
    expect(interceptors.list('run').map(({ id }) => id)).toEqual(['zweite'])
  })

  it('fragt den Host und gibt seine Antwort weiter', async () => {
    const { host, asked } = await supervised([part('wache', { task: { reasons: ['x'] } })])
    const reply = host.interceptors()[0]?.handle(step)
    expect(asked()).toEqual([{ call: 0, key: 'wache', level: 'task', step }])
    host.reply(0, { output: { reject: 'x' } })
    await expect(reply).resolves.toEqual({ answer: { reject: 'x' } })
  })

  it('keine Antwort in fünf Sekunden ist eine Zeitüberschreitung, ein Fehler im Host ein Absturz', async () => {
    const { host } = await supervised([part('wache', { task: { reasons: [] } })])
    const [entry] = host.interceptors()
    const late = entry?.handle(step)
    await vi.advanceTimersByTimeAsync(INTERCEPT_MS)
    await expect(late).resolves.toEqual({ failure: 'timeout' })
    const failed = entry?.handle(step)
    host.reply(1, { reason: 'failed' })
    await expect(failed).resolves.toEqual({ failure: 'crash' })
  })

  it('endet der Host während der Frage, ist das ein Absturz dieses Eingreifers', async () => {
    const { host, exit } = await supervised([part('wache', { task: { reasons: [] } })])
    const reply = host.interceptors()[0]?.handle(step)
    exit()
    await expect(reply).resolves.toEqual({ failure: 'crash' })
  })
})
