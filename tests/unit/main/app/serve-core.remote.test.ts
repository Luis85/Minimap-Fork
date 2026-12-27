/**
 * `minimap serve --remote` im ganzen Zusammenbau (remote-control/85) mit einer Freigabe aus dem Test: Die Auswahl steht
 * mit dem Start fest, und bei jedem Fehler ist nichts freigegeben.
 */
import { mkdirSync, realpathSync, renameSync, statSync, symlinkSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it, onTestFinished, vi } from 'vitest'
import { platform } from '@src/main/adapters/platform'
import { createClientTokens } from '@src/main/agent-api'
import type { AppParts } from '@src/main/app/app-parts'
import { runMinimapCli } from '@src/main/app/minimap-cli'
import { serveCore } from '@src/main/app/serve-core'
import type { ServeShare } from '@src/main/ports/served-share'
import { readCoreEvent } from '@src/shared/agent-api/core-events'
import { doorTokenRequest } from '@src/shared/agent-api/door-frames'
import { absolutePath } from '@src/shared/brands'
import { memoryAgentDoor } from '@tests/fakes/agent-door'
import { memoryClientTokenFile } from '@tests/fakes/client-tokens'
import { memoryFiles } from '@tests/fakes/memory-files'
import { fakeShell, parts, run, settle, started, useComposeFolder } from './compose-fakes'

useComposeFolder()

const pathOf = (name: string): string => join(run.folder, name)
const freed = vi.fn()
const sharing = () =>
  vi.fn<ServeShare>(async () => ({
    dispose: freed,
    state: () => undefined,
    order: async () => undefined,
    watch: () => ({ dispose() {} })
  }))

function served(
  folders: readonly string[],
  over: Partial<AppParts> = {},
  remote: { pair: boolean } | null = { pair: false }
) {
  freed.mockClear()
  // Ohne Fenster ist keins offen.
  started.visible = false
  const events: unknown[] = []
  const shell = fakeShell()
  const door = memoryAgentDoor()
  const app = serveCore(
    {
      ...parts(platform.id),
      agentDoorHost: () => door.host,
      canonicalPath: async (path) => realpathSync.native(path),
      files: { ...memoryFiles({}), folderAt: async (path) => statSync(path).isDirectory() },
      ...over
    },
    shell.shell,
    { onLine: () => {}, onEnd: () => {}, onSignal: () => {}, say: (line) => void events.push(readCoreEvent(line)) },
    folders.map(pathOf),
    undefined,
    remote ?? undefined
  )
  onTestFinished(() => app.dispose())
  return { app, door, events, quit: shell.spy.quit }
}
const named = (event: string) => expect.objectContaining({ event })

describe('Kern mit --remote (remote-control/85)', () => {
  it('gibt vor „bereit“ genau die gewählten Projekte frei, auch wenn ein Client-Token ein drittes öffnet', async () => {
    for (const name of ['a', 'b', 'c']) mkdirSync(pathOf(name))
    const file = memoryClientTokenFile()
    const clients = createClientTokens({ file, endAllOf: () => {}, now: () => 1_000 })
    await clients.load()
    const created = await clients.create('c', absolutePath(pathOf('c')))
    if ('reason' in created) throw new Error(created.reason)
    const serveShare = sharing()
    const { app, door, events } = served(['a', 'b', 'a'], { serveShare, clientTokenFile: () => file }, { pair: true })
    await vi.waitFor(() => expect(events).toEqual([named('ready')]))
    const [client] = clients.list()
    await door.client.ask(doorTokenRequest({ grant: { client: client!.clientId } }))
    const third = await runMinimapCli({
      ...{ argv: ['core', 'status', '--json'], env: { MINIMAP_CLIENT_TOKEN: created.token } },
      ...{ cwd: '/', locale: 'de', door: door.client }
    })
    // Der dritte Ordner ist offen, gehört aber nicht zur Freigabe.
    expect(String(third.stdout)).toContain(pathOf('c'))
    expect(serveShare.mock.calls).toEqual([[{ projects: [pathOf('a'), pathOf('b')], pair: true }]])
    expect(freed).not.toHaveBeenCalled()
    app.dispose()
    expect(freed).toHaveBeenCalledOnce()
  })

  it('ein Fehler beim zweiten Ordner gibt nichts frei und beendet den Kern; danach gelingt ein neuer Versuch', async () => {
    mkdirSync(pathOf('a'))
    const serveShare = sharing()
    const failed = served(['a', 'b'], { serveShare })
    await vi.waitFor(() => expect(failed.quit).toHaveBeenCalled())
    expect(failed.events).toEqual([{ event: 'remote-closed', reason: 'folder-not-found' }])
    expect(serveShare).not.toHaveBeenCalled()
    failed.app.dispose()
    mkdirSync(pathOf('b'))
    const again = served(['a', 'b'], { serveShare })
    await vi.waitFor(() => expect(again.events).toEqual([named('ready')]))
    expect(serveShare).toHaveBeenCalledOnce()
  })

  it('ein Ordner, der seit der Prüfung gegen einen Verweis getauscht wurde, zählt nicht als der gewählte', async () => {
    mkdirSync(pathOf('a'))
    mkdirSync(pathOf('fremd'))
    renameSync(pathOf('a'), pathOf('alt'))
    symlinkSync(pathOf('fremd'), pathOf('a'), 'dir')
    const serveShare = sharing()
    const { events } = served(['a'], { serveShare })
    await vi.waitFor(() => expect(events).toEqual([{ event: 'remote-closed', reason: 'folder-not-found' }]))
    expect(serveShare).not.toHaveBeenCalled()
  })

  it.each([
    ['lehnt ab', vi.fn<ServeShare>(async () => ({ reason: 'remote-failed' })), 'remote-failed'],
    ['wirft', vi.fn<ServeShare>(async () => Promise.reject(new Error('belegt'))), 'remote-failed'],
    ['fehlt in diesem Programm', undefined, 'remote-unavailable']
  ])('die Freigabe %s: der Kern nennt den Grund und endet', async (_name, serveShare, reason) => {
    mkdirSync(pathOf('a'))
    const { events, quit } = served(['a'], { serveShare })
    await vi.waitFor(() => expect(quit).toHaveBeenCalled())
    expect(events).toEqual([{ event: 'remote-closed', reason }])
  })

  it('bleibt die lokale Tür zu, beginnt keine Freigabe', async () => {
    mkdirSync(pathOf('a'))
    const serveShare = sharing()
    const host = { open: async () => ({ reason: 'listen-failed' as const }) }
    const { events } = served(['a'], { serveShare, agentDoorHost: () => host as never })
    await vi.waitFor(() => expect(events).toEqual([{ event: 'closed', reason: 'listen-failed' }]))
    expect(serveShare).not.toHaveBeenCalled()
  })

  it('ein gewöhnliches serve fragt nie nach der Freigabe', async () => {
    mkdirSync(pathOf('a'))
    const serveShare = sharing()
    const { events } = served(['a', 'fehlt'], { serveShare }, null)
    await vi.waitFor(() => expect(events).toEqual([named('ready')]))
    await settle()
    expect(serveShare).not.toHaveBeenCalled()
  })
})
