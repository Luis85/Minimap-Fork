/**
 * Umgebungen ohne Fenster im ganzen Zusammenbau (agenten-zugriff/47, E80): `minimap serve --folder` und der Ordner eines
 * Client-Tokens, gefragt mit der CLI über die Tür.
 */
import { platform } from '@src/main/adapters/platform'
import { existsSync, mkdirSync, readFileSync, realpathSync, rmSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it, onTestFinished, vi } from 'vitest'
import { createClientTokens } from '@src/main/agent-api'
import { runMinimapCli } from '@src/main/app/minimap-cli'
import { serveCore } from '@src/main/app/serve-core'
import { doorRequest, doorTokenRequest } from '@src/shared/agent-api/door-frames'
import { doorFoldersRequest, doorListRequest } from '@src/shared/agent-api/door-list'
import { absolutePath } from '@src/shared/brands'
import { memoryAgentDoor } from '@tests/fakes/agent-door'
import { memoryClientTokenFile } from '@tests/fakes/client-tokens'
import { memoryGrantJournalFile } from '@tests/fakes/grant-journal'
import { memoryFiles } from '@tests/fakes/memory-files'
import { fakeShell, parts, run, settle, useComposeFolder } from './compose-fakes'

useComposeFolder()

const FALSE_TOKEN = `mmc_${'x'.repeat(43)}`

/** Ein Kern mit einem Client-Token je Ordner in `clients`; `folders` stehen hinter `serve`. */
async function served({ clients: named = [] as string[], folders = [] as string[] } = {}) {
  const pathOf = (name: string) => join(run.folder, name)
  for (const name of new Set([...named, ...folders])) mkdirSync(pathOf(name))
  const clientTokenFile = memoryClientTokenFile()
  const clients = createClientTokens({ file: clientTokenFile, endAllOf: () => {}, now: () => 1_000 })
  await clients.load()
  const tokens: Record<string, string> = {}
  for (const name of named) {
    const created = await clients.create(name, absolutePath(pathOf(name)))
    if ('reason' in created) throw new Error(created.reason)
    tokens[name] = created.token
  }
  const grants = memoryGrantJournalFile()
  const door = memoryAgentDoor()
  const said: string[] = []
  const base = parts(platform.id)
  const app = serveCore(
    {
      ...base,
      agentDoorHost: () => door.host,
      clientTokenFile: () => clientTokenFile,
      grantJournalFile: () => grants,
      canonicalPath: async (path) => realpathSync.native(path),
      files: { ...memoryFiles({}), folderAt: async (path) => statSync(path).isDirectory() }
    },
    fakeShell().shell,
    { onLine: () => {}, onEnd: () => {}, onSignal: () => {}, say: (line) => void said.push(line) },
    folders.map(pathOf)
  )
  onTestFinished(() => app.dispose())
  await settle()
  for (const { clientId } of clients.list()) {
    await door.client.ask(doorTokenRequest({ grant: { client: clientId } }))
  }
  const ask = async (name: string, ...argv: string[]) => {
    const env = { MINIMAP_CLIENT_TOKEN: tokens[name] ?? name }
    const out = await runMinimapCli({ argv: [...argv, '--json'], env, cwd: '/', locale: 'de', door: door.client })
    const { ok, reason, result } = JSON.parse(String(out.stdout)) as {
      ok: boolean
      reason?: string
      result?: { environments?: string[] }
    }
    return {
      ok,
      exitCode: out.exitCode,
      ...(reason && { reason }),
      ...(result?.environments && { open: result.environments })
    }
  }
  return { app, ask, clients, door, grants, pathOf, said, tokens, watcher: base.watcher }
}

describe('Umgebungen ohne Fenster (agenten-zugriff/47)', () => {
  it('--folder: beide sind mit „bereit“ offen, und core.status nennt jedem Aufrufer nur seine', async () => {
    const { ask, pathOf, said } = await served({ folders: ['a', 'b'], clients: ['a', 'b'] })
    await vi.waitFor(() => expect(said).toEqual([expect.stringContaining('ready')]))
    expect(await ask('a', 'core', 'status')).toMatchObject({ ok: true, open: [pathOf('a')] })
    expect(await ask('b', 'core', 'status')).toMatchObject({ ok: true, open: [pathOf('b')] })
  })

  it('ein Client-Token öffnet erst beim Aufruf; falsches oder keines öffnet nie etwas, auch nicht mit --folder', async () => {
    const { ask, door, pathOf } = await served({ clients: ['a'] })
    // Vor dem ersten gültigen Aufruf fehlt der Ordner: Hätte der Kern ihn schon offen, antwortete er trotzdem.
    rmSync(pathOf('a'), { recursive: true })
    expect(await ask(FALSE_TOKEN, 'board', 'show', '--folder', pathOf('a'))).toMatchObject({ reason: 'no-caller' })
    const none = doorRequest({ operation: 'board.show', input: {}, tokens: {}, folder: pathOf('a') })
    expect(await door.client.ask(none)).toMatchObject({ reply: { reason: 'no-caller' } })
    expect(await ask('a', 'core', 'status')).toMatchObject({ ok: true, open: [] })
    mkdirSync(pathOf('a'))
    expect(await ask('a', 'core', 'status')).toMatchObject({ ok: true, open: [pathOf('a')] })
  })

  it('fehlt der Ordner des Tokens, antworten nur die Operationen für das ganze Profil', async () => {
    const { ask, pathOf } = await served({ clients: ['a'] })
    rmSync(pathOf('a'), { recursive: true })
    expect(await ask('a', 'core', 'status')).toMatchObject({ ok: true, open: [] })
    expect(await ask('a', 'catalog', 'list')).toMatchObject({ ok: true })
    const closed = { ok: false, reason: 'environment-not-open', exitCode: 4 }
    expect(await ask('a', 'board', 'show')).toEqual(closed)
    expect(await ask('a', 'view', 'windows')).toEqual(closed)
    mkdirSync(pathOf('a'))
    // Jetzt antwortet das Board selbst: Der leere Ersatz der Dateien kennt keins.
    expect(await ask('a', 'board', 'show')).toMatchObject({ reason: 'board-unavailable' })
  })

  it.each([[['a']], [[]]])(
    'gelöscht nach dem Öffnen (--folder: %j): core.status nennt ihn nicht mehr, der Rest nennt den Grund (P2-1)',
    async (folders) => {
      const { ask, pathOf } = await served({ clients: ['a'], folders })
      expect(await ask('a', 'core', 'status')).toMatchObject({ open: [pathOf('a')] })
      rmSync(pathOf('a'), { recursive: true })
      const closed = { ok: false, reason: 'environment-not-open', exitCode: 4 }
      expect(await ask('a', 'view', 'windows')).toEqual(closed)
      expect(await ask('a', 'board', 'show')).toEqual(closed)
      expect(await ask('a', 'core', 'status')).toMatchObject({ ok: true, open: [] })
      mkdirSync(pathOf('a'))
      expect(await ask('a', 'core', 'status')).toMatchObject({ ok: true, open: [pathOf('a')] })
    }
  )

  it('gelöscht nach dem Öffnen: Der Wächter der Umgebung endet, und mit dem Ordner beginnt er neu', async () => {
    const { ask, pathOf, watcher } = await served({ clients: ['a'] })
    await ask('a', 'core', 'status')
    await vi.waitFor(() => expect(watcher.at(pathOf('a'))).toBeDefined())
    rmSync(pathOf('a'), { recursive: true })
    await ask('a', 'core', 'status')
    expect(watcher.at(pathOf('a'))).toBeUndefined()
    mkdirSync(pathOf('a'))
    await ask('a', 'core', 'status')
    await vi.waitFor(() => expect(watcher.at(pathOf('a'))).toBeDefined())
  })

  it('--folder und Eingabe eines Aufrufs öffnen nichts; es zählt der Ordner aus dem Token', async () => {
    const { ask, pathOf } = await served({ clients: ['a', 'b'] })
    expect(await ask('a', 'core', 'status', '--folder', pathOf('b'))).toMatchObject({ open: [pathOf('a')] })
    rmSync(pathOf('b'), { recursive: true })
    // Wäre „b“ schon offen, gälte es hier weiter als offen.
    expect(await ask('b', 'core', 'status')).toMatchObject({ ok: true, open: [] })
  })

  it('ein zweites serve --folder hört, welche der genannten Ordner offen sind, sonst keinen (P2-2)', async () => {
    const { door, pathOf, said } = await served({ folders: ['a', 'b'] })
    await vi.waitFor(() => expect(said).toHaveLength(1))
    const asked = await door.client.ask(doorFoldersRequest([pathOf('a'), pathOf('c')]))
    expect(asked).toMatchObject({ reply: { ok: true, result: { open: [pathOf('a')] } } })
    const plain = await door.client.ask(doorListRequest({}))
    expect(JSON.stringify(plain)).not.toContain(run.folder)
  })

  it('ein widerrufenes Token öffnet nichts, und kein Ordner steht danach unter den zuletzt geöffneten', async () => {
    const { ask, clients, door } = await served({ clients: ['a', 'b'], folders: ['a'] })
    expect(await ask('a', 'core', 'status')).toMatchObject({ ok: true })
    const gone = clients.list().find(({ name }) => name === 'b')
    await door.client.ask(doorTokenRequest({ revoke: { client: gone!.clientId } }))
    expect(await ask('b', 'core', 'status')).toMatchObject({ ok: false, reason: 'no-caller' })
    const recent = join(run.folder, 'environments.json')
    expect(existsSync(recent) ? readFileSync(recent, 'utf8') : '').not.toContain(run.folder)
  })
})

describe('das Journal der Erteilungen ohne Fenster (agenten-zugriff/45)', () => {
  it('jede Stufe steht mit ihrem Ordner darin, und ihr Ende mit dem Widerruf und dem Kern; das Öffnen erteilt nichts', async () => {
    const { app, ask, clients, door, grants, pathOf } = await served({ clients: ['a', 'b'], folders: ['a'] })
    const line = (kind: string, name: string, way: string) => ({ kind, environment: pathOf(name), level: 'see', way })
    const given = [line('granted', 'a', 'cli-grant'), line('granted', 'b', 'cli-grant')]
    expect(grants.entries).toMatchObject([{ kind: 'began' }, ...given])
    // Beide Ordner sind jetzt ohne Fenster offen; das ist keine Stufe.
    for (const name of ['a', 'b']) expect(await ask(name, 'core', 'status')).toMatchObject({ ok: true })
    expect(grants.entries).toHaveLength(3)
    const gone = clients.list().find(({ name }) => name === 'b')
    await door.client.ask(doorTokenRequest({ revoke: { client: gone!.clientId } }))
    app.dispose()
    expect(grants.entries.slice(3)).toMatchObject([
      line('ended', 'b', 'token-revoked'),
      { kind: 'token-revoked', environment: pathOf('b'), way: 'cli-revoke' },
      line('ended', 'a', 'core-ended')
    ])
  })

  it('ein zweiter Start, der die Instanz nicht bekommt, öffnet das Journal nicht', () => {
    const grantJournalFile = vi.fn(() => memoryGrantJournalFile())
    const channel = { onLine: () => {}, onEnd: () => {}, onSignal: () => {}, say: () => {} }
    const app = serveCore({ ...parts(platform.id), grantJournalFile }, fakeShell({ single: false }).shell, channel)
    onTestFinished(() => app.dispose())
    expect(grantJournalFile).not.toHaveBeenCalled()
  })
})
