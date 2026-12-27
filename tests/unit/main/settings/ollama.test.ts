import { jsonSettings } from '@src/main/adapters/app-data/settings'
import { expect, it, vi } from 'vitest'
import type { WorktreeLink } from '@src/main/ports/project-places'
import { createSettings, noWorktrees, ollamaSettings } from '@src/main/settings'
import { absolutePath } from '@src/shared/brands'
import { fakeAppData } from '@tests/fakes/app-data'
import { ownWindow, settingsProfile } from '@tests/unit/main/settings/settings-profile.testutil'

function settings(stored: Record<string, unknown>) {
  const appData = fakeAppData({ read: () => ({ ok: true, value: stored }) })
  return createSettings({ store: jsonSettings(appData), broadcast: vi.fn(), log: { info: vi.fn(), error: vi.fn() } })
}

const http = (name: string) => ({ name, transport: { type: 'http' as const, url: 'http://127.0.0.1:3000/mcp' } })
const stdio = (name: string) => ({ name, transport: { type: 'stdio' as const, command: 'node', args: ['s.js'] } })

it('liest Port und Kontext je Modell bei jedem Aufruf neu (ollama-integration/09)', () => {
  const store = settings({ ollamaPort: 11500, ollamaContexts: { 'qwen3:1.7b': 16384 } })
  const ollama = ollamaSettings(() => store)
  expect(ollama.port()).toBe(11500)
  expect(ollama.contextLength('qwen3:1.7b')).toBe(16384)
  expect(ollama.contextLength('llama3.2:1b')).toBe(8192)
  store.set('ollamaPort', 11600)
  store.set('ollamaContexts', { 'llama3.2:1b': 4096 })
  expect(ollama.port()).toBe(11600)
  expect(ollama.contextLength('llama3.2:1b')).toBe(4096)
})

it('ein gespeicherter Port außerhalb der Grenzen gilt als 11434', () => {
  expect(ollamaSettings(() => settings({ ollamaPort: 0 })).port()).toBe(11434)
})

/** Die Namen der Server je Ordner; `links` nennt, was kein eigener Ordner ist. */
function profileWith(
  folders: Record<string, unknown>,
  { all = [] as unknown[], links = {} as Record<string, WorktreeLink>, paths = 'posix' as 'posix' | 'win32' } = {}
) {
  const linkOf = (path: string) => links[path] ?? ({ kind: 'own' } as const)
  const profile = settingsProfile({ worktrees: { ...noWorktrees, linkOf }, paths })
  profile.write('settings.json', { ollamaMcpServers: all, ollamaFolderMcpServers: folders })
  const started = profile.start()
  return { started, servers: (folder: string) => started.ollamaServers(absolutePath(folder)) }
}

it('nimmt für einen Ordner seine eigenen Server vor denen für alle Ordner, gleicher Name verdeckt, immer frisch', async () => {
  const folders = { '/repo': [stdio('docs')], '/other': [http('other')] }
  const { servers, started } = profileWith(folders, { all: [http('docs'), stdio('files')] })
  expect(await servers('/repo')).toEqual([stdio('docs'), stdio('files')])
  expect(await servers('/elsewhere')).toEqual([http('docs'), stdio('files')])
  expect(await started.saveServers([{ change: { remove: 'docs' } }], ownWindow)).toEqual({ ok: true })
  expect(await started.saveServers([{ change: { remove: 'files' } }], ownWindow)).toEqual({ ok: true })
  expect(await servers('/elsewhere')).toEqual([])
})

it('gilt auch in Ordnern darin, der nächste Ordner zuerst', async () => {
  const { servers } = profileWith({ '/repo': [http('outer')], '/repo/.claude/worktrees/a': [http('inner')] })
  expect(await servers('/repo/.claude/worktrees/a')).toEqual([http('inner')])
  expect(await servers('/repo/sub')).toEqual([http('outer')])
  expect(await servers('/repository')).toEqual([])
  const windows = profileWith({ 'C:\\repo': [http('win')] }, { paths: 'win32' })
  expect(await windows.servers('C:\\repo\\wt')).toEqual([http('win')])
})

it('gilt für einen Worktree des Ordners, wo immer er liegt; sein eigener Eintrag geht vor (E324)', async () => {
  const linked = (folder: string, counterpart = '/repo') => ({ kind: 'worktree', folder, counterpart }) as const
  const links = {
    '/repo.worktrees/feature': linked('/repo.worktrees/feature'),
    '/repo.worktrees/feature/sub': linked('/repo.worktrees/feature', '/repo/sub'),
    '/anderswo/a': linked('/anderswo/a')
  }
  const { servers } = profileWith({ '/repo': [http('repo')], '/anderswo/a': [http('a')] }, { links })
  expect(await servers('/repo.worktrees/feature')).toEqual([http('repo')])
  expect(await servers('/repo.worktrees/feature/sub')).toEqual([http('repo')])
  expect(await servers('/anderswo/a')).toEqual([http('a')])
  expect(await servers('/repo.other/feature')).toEqual([])
})

it('gibt einem Ordner, dessen Zugehörigkeit nicht feststeht oder dessen Hauptordner unlesbar ist, keine Server', async () => {
  const links = {
    '/repo/fremd': { kind: 'unknown' },
    '/w': { kind: 'worktree', folder: '/w', counterpart: '/kaputt' }
  } as const
  const folders = { '/repo': [http('repo')], '/kaputt': 'nein', '/w': [http('eigen')] }
  const { servers } = profileWith(folders, { links, all: [http('global')] })
  expect(await servers('/repo/fremd')).toEqual([http('global')])
  expect(await servers('/w')).toEqual([http('global')])
})
