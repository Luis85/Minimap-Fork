/**
 * Das Fenster zeigt weniger, als gespeichert ist (app-rahmen/133): Eine Datei war kurz gesperrt, oder in einem Worktree gilt
 * gerade nichts. Was es nicht zeigte, geht beim nächsten Speichern nicht verloren. An Profilen auf der Platte.
 */
import { beforeEach, describe, expect, it } from 'vitest'
import { settings as contract } from '@src/shared/contract/settings'
import { APP_FILES, type AppData } from '@src/main/ports/app-data'
import type { WorktreeLink } from '@src/main/ports/project-places'
import { noWorktrees } from '@src/main/settings'
import { absolutePath } from '@src/shared/brands'
import type { McpServer } from '@src/shared/local-agent/mcp-servers'
import { ownWindow, settingsProfile } from '@tests/unit/main/settings/settings-profile.testutil'

const a = absolutePath('/a')
const c = absolutePath('/c')
const w = absolutePath('/w')
const stdio = (name: string, value: string): McpServer => ({ name, transport: { type: 'stdio', command: 'node', args: [], env: { K: value } } }) // prettier-ignore
const http = (name: string): McpServer => ({ name, transport: { type: 'http', url: 'http://127.0.0.1:1/mcp' } })

let profile: ReturnType<typeof settingsProfile>
beforeEach(() => (profile = settingsProfile()))
const names = (servers: readonly { name: string }[]) => servers.map(({ name }) => name)

/** Ein Start, bei dem sich eine Datei sperren lässt, wie von einem anderen Programm. */
function lockable(file: string, isBusy = false) {
  const lock = { isBusy }
  const settings = profile.start((data: AppData) => ({
    ...data,
    read: (one) => (one === file && lock.isBusy ? { ok: false, reason: 'io' } : data.read(one)),
    update: (one, ...rest) => (one === file && lock.isBusy ? { ok: false, reason: 'io' } : data.update(one, ...rest))
  }))
  return { lock, settings }
}

describe('settings.json ist gesperrt, solange die MCP-Server noch dort liegen', () => {
  const both = [stdio('x', 'S1'), stdio('y', 'S2')]
  const saved = { ollamaMcpServers: both, ollamaFolderMcpServers: { [a]: [stdio('alt', 'S3')] } }
  beforeEach(() => {
    profile.write('settings.json', saved)
    // Ohne Schlüsselbund bleiben sie dauerhaft dort.
    profile.secrets.break('unavailable')
  })

  it('mitten im Lauf: Die zuletzt gelesenen Listen gelten weiter, für Fenster und Start', async () => {
    const { lock, settings } = lockable(APP_FILES.settings)
    const before = settings.all()
    lock.isBusy = true
    expect(settings.all()).toEqual(before)
    expect(names(await settings.ollamaServers(a))).toEqual(['alt', 'x', 'y'])
  })

  it.each([
    ['mitten im Lauf', false],
    ['schon beim Start', true]
  ])('%s: Speichern lehnt Minimap ab, und danach gilt, was vorher galt', async (_case, isAtStart) => {
    const { lock, settings } = lockable(APP_FILES.settings, isAtStart)
    settings.all()
    lock.isBusy = true
    const changes = [{ change: { remove: 'x' } }, { folder: a, change: { set: http('neu') } }]
    for (const one of changes) expect(await settings.saveServers([one], ownWindow)).toEqual({ reason: 'failed' })
    lock.isBusy = false
    for (const one of [settings, profile.start()]) expect(names(await one.ollamaServers(a))).toEqual(['alt', 'x', 'y'])
    // Danach gelingt das Entfernen, und es bleibt dabei.
    settings.all()
    for (const remove of ['x', 'y'])
      expect(await settings.saveServers([{ change: { remove } }], ownWindow)).toEqual({ ok: true })
    expect(names(await profile.start().ollamaServers(a))).toEqual(['alt'])
  })

  it('schon beim Start: unlesbar statt leer, und Speichern aus dem leeren Fenster behält, was es nicht zeigte', async () => {
    const { lock, settings } = lockable(APP_FILES.settings, true)
    expect(settings.all().ollamaMcpServers).toEqual([])
    expect(settings.standing().unreadable).toEqual(
      expect.arrayContaining([{ key: 'ollamaMcpServers' }, { key: 'ollamaFolderMcpServers' }])
    )
    await settings.bringSecrets()
    expect(settings.standing().secrets).toEqual({ reason: 'failed' })
    lock.isBusy = false
    expect(await settings.saveServers([{ change: { set: http('neu') } }], ownWindow)).toEqual({ ok: true })
    expect(await profile.start().ollamaServers(c)).toEqual(expect.arrayContaining([...both, http('neu')]))
  })

  it('geht sie mitten im Lauf kaputt, steht das im Fenster, und eine neu gewählte Liste gilt vor einer reparierten alten', async () => {
    const settings = profile.start()
    settings.all()
    profile.write('settings.json', '{ kaputt')
    expect(await settings.ollamaServers(a)).toEqual([])
    expect(settings.standing().unreadable).toContainEqual({ key: 'ollamaMcpServers' })
    const lists = [{ change: { set: http('neu') } }, { folder: a, change: { set: http('eigen') } }]
    expect(await settings.saveServers(lists, ownWindow)).toEqual({ ok: true })
    profile.write('settings.json', { ...saved, ollamaFolderMcpServers: { ...saved.ollamaFolderMcpServers, [c]: both } })
    profile.secrets.break(undefined)
    const next = profile.start()
    for (const isMoved of [false, true]) {
      if (isMoved) await next.bringSecrets()
      expect(names(await next.ollamaServers(a))).toEqual(['eigen', 'neu'])
      expect(await next.ollamaServers(c)).toEqual([...both, http('neu')])
    }
  })
})

describe('Werte je Ordner nach einer Sperre beim Start', () => {
  const old = {
    markdownImageAccess: { [a]: { 'evil.example': 'block' }, [c]: { 'c.example': 'block' } },
    agentApiAccess: { [a]: { 'client:x': 'off' }, [c]: { 'client:y': 'see' } }
  } as const
  const allow = (host: string) => ({ key: 'markdownImageAccess' as const, value: { [a]: { [host]: 'allow' as const } } }) // prettier-ignore

  it('settings.json vor dem Umzug: Sie ziehen nach, sobald es geht, und bis dahin nimmt Minimap keine Wahl an', () => {
    profile.write('settings.json', { ...old, mcpServerMinimap: false })
    const { lock, settings } = lockable(APP_FILES.settings, true)
    expect(settings.all().markdownImageAccess).toEqual({})
    settings.fromWindow(allow('good.example'), ownWindow, a)
    expect(settings.isSaved('markdownImageAccess')).toBe(false)
    lock.isBusy = false
    expect(settings.get('agentApiAccess')).toEqual(old.agentApiAccess)
    expect(settings.get('mcpServerInbox')).toBe(true)
    expect(settings.get('mcpServerMinimap')).toBe(false)
    settings.fromWindow(allow('good.example'), ownWindow, a)
    const next = profile.start()
    expect(next.get('markdownImageAccess')).toEqual({
      ...old.markdownImageAccess,
      [a]: { 'evil.example': 'block', 'good.example': 'allow' }
    })
    expect(settings.standing().unreadable).toEqual([])
  })

  it('folder-settings.json: Eine Wahl danach lässt andere Ordner und eine nie gezeigte Sperre stehen', () => {
    profile.write('settings.json', old)
    profile.start()
    const { lock, settings } = lockable(APP_FILES.folderSettings, true)
    settings.all()
    // Diese Wahl kommt nicht an und gilt nur im Speicher.
    settings.fromWindow(allow('erste.example'), ownWindow, a)
    settings.setAtGate('agentApiAccess', { [a]: { 'client:z': 'see' } })
    lock.isBusy = false
    settings.fromWindow(allow('good.example'), ownWindow, a)
    settings.setAtGate('agentApiAccess', { [a]: { 'client:x': 'off', 'client:z': 'see' } })
    const next = profile.start()
    expect(next.get('markdownImageAccess')[c]).toEqual({ 'c.example': 'block' })
    expect(next.get('markdownImageAccess')[a]).toMatchObject({ 'evil.example': 'block', 'good.example': 'allow' })
    expect(next.get('agentApiAccess')).toEqual({ ...old.agentApiAccess, [a]: { 'client:x': 'off', 'client:z': 'see' } })
  })
})

describe('Ein Worktree, in dem gerade nichts gilt', () => {
  let link: WorktreeLink = { kind: 'own' }
  const linked: WorktreeLink = { kind: 'worktree', folder: w, counterpart: a }
  beforeEach(() => {
    link = linked
    const worktrees = {
      ...noWorktrees,
      linkOf: (path: string) => (path === w ? link : ({ kind: 'own' } as const)),
      worktreesOf: (main: string) => (main === a ? [w] : [])
    }
    profile = settingsProfile({ worktrees })
  })
  const images = { [w]: { 'evil.example': 'block' as const } }

  it.each([
    ['seine Zugehörigkeit steht nicht fest', { kind: 'unknown' } as const, {}],
    ['sein Hauptordner ist unlesbar', linked, { [a]: 'kaputt' }]
  ])('%s: Das Fenster nennt ihn, und sein Eintrag übersteht die nächste Wahl', async (_case, now, broken) => {
    profile.write('settings.json', {
      markdownImageAccess: { ...images, ...broken },
      ollamaFolderMcpServers: { [w]: [stdio('own', 'TOKEN')], ...broken }
    })
    link = now
    const settings = profile.start()
    await settings.bringSecrets()
    expect(settings.all().markdownImageAccess[w]).toBeUndefined()
    expect(settings.all().ollamaFolderMcpServers[w]).toBeUndefined()
    for (const key of ['markdownImageAccess', 'ollamaFolderMcpServers'] as const)
      expect(settings.standing().unreadable).toContainEqual({ key, folder: w })
    // Selbst lesbar ist alles: Das Journal der Erteilungen darf seinem Stand trauen.
    expect(settings.readAsStored('agentApiAccess')).toBe(true)

    const value = { [w]: { 'good.example': 'allow' as const } }
    settings.fromWindow({ key: 'markdownImageAccess', value }, ownWindow, w)
    expect(await settings.saveServers([{ folder: w, change: { set: http('neu') } }], ownWindow)).toEqual({ ok: true })
    expect(profile.secrets.values()).toEqual(['TOKEN'])

    link = { kind: 'own' }
    const next = profile.start()
    expect(next.all().markdownImageAccess[w]).toEqual({ 'evil.example': 'block', 'good.example': 'allow' })
    expect(await next.ollamaServers(w)).toEqual(expect.arrayContaining([stdio('own', 'TOKEN'), http('neu')]))
  })

  it('auch ohne eigenen Eintrag steht er da, wenn der Hauptordner unlesbar ist', () => {
    profile.write('settings.json', { agentApiAccess: { [a]: 'kaputt' } })
    expect(profile.start().standing().unreadable).toEqual([
      { key: 'agentApiAccess', folder: a },
      { key: 'agentApiAccess', folder: w }
    ])
  })

  it('was das Fenster zeigte und entfernt, bleibt entfernt, auch wenn inzwischen nichts mehr gilt', async () => {
    profile.write('settings.json', { markdownImageAccess: images, ollamaFolderMcpServers: { [w]: [http('own')] } })
    const settings = profile.start()
    settings.all()
    link = { kind: 'unknown' }
    settings.fromWindow({ key: 'markdownImageAccess', value: { [w]: {} } }, ownWindow, w)
    await settings.saveServers([{ folder: w, change: { remove: 'own' } }], ownWindow)
    link = { kind: 'own' }
    const next = profile.start()
    expect(next.all().markdownImageAccess[w]).toEqual({})
    expect(await next.ollamaServers(w)).toEqual([])
  })

  it('sieht ein zweites Fenster etwas anderes, erfährt es auch das erste', () => {
    profile.write('settings.json', { markdownImageAccess: images })
    const settings = profile.start()
    settings.all()
    link = { kind: 'unknown' }
    settings.all()
    expect(profile.broadcast).toHaveBeenCalledExactlyOnceWith(contract.changed, {
      key: 'markdownImageAccess',
      value: {}
    })
  })
})

describe('Windows: Der Ordner heißt jetzt anders geschrieben', () => {
  const stored = absolutePath('C:\\Proj')
  const now = absolutePath('C:\\proj')

  it('Das Fenster findet Server und Bildregeln unter der neuen Schreibweise, und Speichern verliert nichts', async () => {
    const realPath = (path: string) => (path.toLowerCase() === 'c:\\proj' ? now : path)
    profile = settingsProfile({ paths: 'win32', worktrees: { ...noWorktrees, realPath } })
    profile.write('settings.json', {
      markdownImageAccess: { [stored]: { 'evil.example': 'block' } },
      ollamaFolderMcpServers: { [stored]: [stdio('x', 'S1')] }
    })
    const settings = profile.start()
    for (const isMoved of [false, true]) {
      if (isMoved) await settings.bringSecrets()
      expect(Object.keys(settings.all().ollamaFolderMcpServers)).toEqual([now])
      expect(settings.all().markdownImageAccess).toEqual({ [now]: { 'evil.example': 'block' } })
    }
    const change = { set: http('neu') }
    expect(await settings.saveServers([{ folder: now, change }], ownWindow)).toEqual({ ok: true })
    const value = { [now]: { 'evil.example': 'block' as const, 'good.example': 'allow' as const } }
    settings.fromWindow({ key: 'markdownImageAccess', value }, ownWindow, now)
    const next = profile.start()
    expect(await next.ollamaServers(now)).toEqual([stdio('x', 'S1'), http('neu')])
    expect(next.all().markdownImageAccess).toEqual(value)
    expect(profile.secrets.values()).toEqual(['S1'])
  })
})
