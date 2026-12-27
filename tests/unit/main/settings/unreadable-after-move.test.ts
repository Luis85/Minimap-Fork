/**
 * Nach dem Umzug wird die neue Ablage unlesbar oder ist kurz gesperrt (app-rahmen/133, E133): Die alten Werte in
 * `settings.json` gelten nie wieder, auch widerrufene nicht. An Profilen auf der Platte.
 */
import { beforeEach, describe, expect, it } from 'vitest'
import { APP_FILES, type AppData } from '@src/main/ports/app-data'
import type { WorktreeLink } from '@src/main/ports/project-places'
import { noWorktrees } from '@src/main/settings'
import { absolutePath } from '@src/shared/brands'
import { ownWindow, settingsProfile } from '@tests/unit/main/settings/settings-profile.testutil'

const a = absolutePath('/a')
const z = absolutePath('/z')
const w = absolutePath('/w')
const VALUES = 'setting-values.json'
const FOLDERS = 'folder-settings.json'
const http = (name: string) => ({ name, transport: { type: 'http' as const, url: 'http://127.0.0.1:1/mcp' } })

let profile: ReturnType<typeof settingsProfile>
beforeEach(() => (profile = settingsProfile()))

/** Eine Datei, die ein anderes Programm hält, solange `isBusy` ja sagt. */
const locked =
  (file: string, isBusy: () => boolean) =>
  (data: AppData): AppData => ({
    ...data,
    read: (one) => (one === file && isBusy() ? { ok: false, reason: 'io' } : data.read(one)),
    update: (one, ...rest) => (one === file && isBusy() ? { ok: false, reason: 'io' } : data.update(one, ...rest))
  })

describe('Zugriffe und Bildfreigaben', () => {
  const old = {
    agentApiAccess: { [a]: { 'client:a': 'control' } },
    markdownImageAccess: { [a]: { 'x.example.org': 'allow' } }
  }

  it('ein widerrufener Zugriff gilt auch dann nicht wieder, wenn die kaputte Datei neu entsteht', async () => {
    profile.write('settings.json', old)
    const before = profile.start()
    before.setAtGate('agentApiAccess', { [a]: { 'client:a': 'off' } })
    before.fromWindow({ key: 'markdownImageAccess', value: { [a]: { 'x.example.org': 'block' } } }, ownWindow, a)
    profile.write(FOLDERS, '{ kaputt')
    const settings = profile.start()
    expect(settings.get('agentApiAccess')).toEqual({})
    settings.setAtGate('agentApiAccess', { [z]: { 'client:b': 'see' } })
    for (const one of [settings, profile.start()]) {
      expect(one.applied('agentApiAccess')).toEqual({ [z]: { 'client:b': 'see' } })
      expect(one.applied('markdownImageAccess')).toEqual({})
      // Das Fenster nennt, wo der Nutzer neu wählen muss.
      expect(one.standing().unreadable).toContainEqual({ key: 'agentApiAccess', folder: a })
      expect(one.standing().unreadable).toContainEqual({ key: 'markdownImageAccess', folder: a })
      expect(await one.layer.get('core.agentApiAccess', a)).toMatchObject({ value: {}, source: 'strictest' })
    }
    settings.setAtGate('agentApiAccess', { [z]: { 'client:b': 'see' }, [a]: { 'client:a': 'see' } })
    expect(profile.start().standing().unreadable).not.toContainEqual({ key: 'agentApiAccess', folder: a })
  })

  it.each([
    ['je Ordner', FOLDERS, APP_FILES.folderSettings],
    ['für alle Ordner', VALUES, APP_FILES.settingValues]
  ])('eine beim Start nur gesperrte Ablage %s bringt nichts aus der alten Datei zurück', (_case, _name, file) => {
    profile.write('settings.json', { workflowLayout: 'list' })
    profile.start()
    // Eine ältere App trägt danach etwas ein: Nach dem Umzug zählt das nicht.
    profile.write('settings.json', { ...old, mcpEndpointAutoStart: true })
    let isBusy = true
    const settings = profile.start(locked(file, () => isBusy))
    isBusy = false
    expect(settings.get('agentApiAccess')).toEqual({})
    expect(settings.layer.current('core.agentApiAccess', a)).toEqual({})
    expect(settings.get('mcpEndpointAutoStart')).toBe(false)
  })
})

describe('MCP-Server von Ollama', () => {
  const old = { ollamaMcpServers: [http('g')], ollamaFolderMcpServers: { [a]: [http('b')] } }
  const removeAll = (settings: ReturnType<typeof profile.start>) =>
    settings.saveServers([{ change: { remove: 'g' } }, { folder: a, change: { remove: 'b' } }], ownWindow)

  it('ein entfernter Server startet nicht wieder: im selben Lauf, nach einem Neustart und mit neuen Dateien', async () => {
    profile.write('settings.json', old)
    const settings = profile.start()
    expect(await settings.ollamaServers(a)).toHaveLength(2)
    expect(await removeAll(settings)).toEqual({ ok: true })
    for (const name of [VALUES, FOLDERS]) profile.write(name, '{ kaputt')
    const unreadable = [{ key: 'ollamaMcpServers' }, { key: 'ollamaFolderMcpServers' }]
    for (const one of [settings, profile.start()]) {
      expect(await one.ollamaServers(a)).toEqual([])
      expect(one.standing().unreadable).toEqual(expect.arrayContaining(unreadable))
    }
    settings.set('language', 'de')
    settings.setAtGate('agentApiAccess', { [z]: { 'client:a': 'see' } })
    const next = profile.start()
    expect(await next.ollamaServers(a)).toEqual([])
    expect(next.standing().unreadable).toContainEqual({ key: 'ollamaMcpServers' })
    expect(next.standing().unreadable).toContainEqual({ key: 'ollamaFolderMcpServers', folder: a })
    // Eine neue Liste gilt wieder.
    expect(await next.saveServers([{ folder: a, change: { set: http('neu') } }], ownWindow)).toEqual({ ok: true })
    expect(await profile.start().ollamaServers(a)).toEqual([http('neu')])
  })

  it.each([APP_FILES.settingValues, APP_FILES.folderSettings])(
    'auch nicht, solange %s nur gesperrt ist',
    async (file) => {
      profile.write('settings.json', old)
      await removeAll(profile.start())
      let isBusy = true
      const settings = profile.start(locked(file, () => isBusy))
      expect(await settings.ollamaServers(a)).toEqual([])
      isBusy = false
      expect(await settings.ollamaServers(a)).toEqual([])
    }
  )
})

describe('Ein Worktree, dessen Hauptordner keinen lesbaren Eintrag hat', () => {
  const link: WorktreeLink = { kind: 'worktree', folder: w, counterpart: a }
  const worktrees = { ...noWorktrees, linkOf: (path: string) => (path === w ? link : ({ kind: 'own' } as const)) }
  beforeEach(() => (profile = settingsProfile({ worktrees })))

  /** Der Nutzer wählt etwas nur im Worktree. */
  async function chooseInWorktree() {
    const settings = profile.start()
    settings.setAtGate('agentApiAccess', { [w]: { 'client:a': 'control' } })
    settings.fromWindow({ key: 'markdownImageAccess', value: { [w]: { 'x.example.org': 'allow' } } }, ownWindow, w)
    expect(await settings.saveServers([{ folder: w, change: { set: http('eigen') } }], ownWindow)).toEqual({ ok: true })
    return settings
  }

  it.each([
    ['die alte Datei war vor dem Umzug kaputt', 'settings.json'],
    ['die neue Datei ersetzt eine kaputte', FOLDERS]
  ])('erlaubt nichts, auch nicht mit eigenem Eintrag: %s', async (_case, file) => {
    profile.write(file, '{ kaputt')
    const settings = await chooseInWorktree()
    expect(await settings.layer.get('core.agentApiAccess', w)).toMatchObject({ value: {}, source: 'strictest' })
    expect(settings.applied('agentApiAccess')).toEqual({})
    expect(settings.all().markdownImageAccess).toEqual({})
    expect(settings.all().ollamaFolderMcpServers).toEqual({})
    expect(await settings.ollamaServers(w)).toEqual([])
    expect(settings.standing().unreadable.map(({ key }) => key)).toContain('agentApiAccess')
    // Wählt der Nutzer im Hauptordner, gilt der Worktree wieder.
    settings.setAtGate('agentApiAccess', { ...settings.get('agentApiAccess'), [a]: { 'client:b': 'see' } })
    expect(settings.applied('agentApiAccess')[w]).toEqual({ 'client:a': 'control' })
    await settings.saveServers([{ folder: a, change: { remove: 'b' } }], ownWindow)
    expect(await settings.ollamaServers(w)).toEqual([http('eigen')])
  })

  it('fehlt der Eintrag nur, gilt der eigene', async () => {
    const settings = await chooseInWorktree()
    expect(settings.applied('agentApiAccess')).toEqual({ [w]: { 'client:a': 'control' } })
    expect(await settings.ollamaServers(w)).toEqual([http('eigen')])
  })
})
