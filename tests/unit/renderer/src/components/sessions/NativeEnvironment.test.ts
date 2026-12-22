import { afterEach, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { parse } from 'valibot'
import { mountWithApp } from '@tests/unit/mount'
import { nativeSnapshot } from '@src/shared/sessions/native-session'
import { nativeChangesResult } from '@src/shared/sessions/native-changes'
import type { WorktreeView } from '@src/shared/git/worktrees'
import { useEnvironmentStore } from '@src/renderer/src/stores/environment'
import { useGitBranchStore } from '@src/renderer/src/stores/git-branch'
import { useWorktreesStore } from '@src/renderer/src/stores/worktrees'
import { useExplorerStore } from '@src/renderer/src/stores/explorer'
import { useEditingStore } from '@src/renderer/src/stores/editing'
import { useViewStore } from '@src/renderer/src/stores/view'
import { useDrawerStore } from '@src/renderer/src/stores/drawer'
import NativeEnvironment from '@src/renderer/src/components/sessions/NativeEnvironment.vue'

// Die Fake-API meldet Windows.
const root = 'C:/p/Minimap'
const snapshotOf = (providerId: string) =>
  parse(nativeSnapshot, {
    sessionId: '027b2e9a-bffc-4d8c-89e2-10665685212b',
    providerId,
    accountId: 'user',
    threadId: 'demo',
    phase: 'free',
    sequence: 1,
    lastRun: null
  })
const tree = (path: string, branch: string) =>
  ({ path, branch, base: null, owner: 'user', state: null, since: 0 }) as unknown as WorktreeView
const changed = (entry: string, state: string, added: string[] = ['neu'], removed: string[] = []) => ({
  entry,
  state,
  sequence: 1,
  origin: 'agent',
  version: 'v',
  before: null,
  after: null,
  hunks: [{ start: 1, added, removed }],
  actions: []
})

interface Options {
  cwd?: string
  providerId?: string
  files?: object[]
  instructions?: (string | null)[]
  memory?: boolean
  repository?: boolean
  git?: boolean
}
async function setup(options: Options = {}) {
  const cwd = options.cwd ?? root
  const git = options.git ?? true
  const place = vi.fn().mockResolvedValue({
    value: {
      ...(git && options.repository !== false
        ? { repository: { name: 'MichaelKayos/Minimap', url: 'https://github.com/MichaelKayos/Minimap' } }
        : {}),
      memory: options.memory ?? true
    }
  })
  const changes = vi.fn().mockResolvedValue({
    value: parse(nativeChangesResult, { cwd, partial: false, turns: [], files: options.files ?? [] })
  })
  const existingFiles = vi.fn().mockResolvedValue(options.instructions ?? [null, null])
  const openMemory = vi.fn().mockResolvedValue({ value: true })
  const openExternal = vi.fn()
  const ctx = mountWithApp(NativeEnvironment, {
    props: { snapshot: snapshotOf(options.providerId ?? 'claude'), cwd },
    api: { native: { place, changes, openMemory }, explorer: { existingFiles }, app: { openExternal } }
  })
  useEnvironmentStore().environment = { name: 'Minimap', path: root }
  if (git) {
    useGitBranchStore().branch = 'main'
    useWorktreesStore().worktrees = [
      tree(root + '/.wt/a', 'feature/a'),
      tree(root + '/.wt/b', 'feature/b'),
      tree(root + '/.wt/c', 'feature/c'),
      tree(root + '/.wt/d', 'feature/d'),
      tree(root + '/.wt/e', 'feature/e')
    ]
  }
  await flushPromises()
  const rows = (name: string) => ctx.wrapper.findAll(`[data-row=${name}]`)
  return { ...ctx, place, changes, existingFiles, openMemory, openExternal, rows }
}
const mounted: { unmount(): void }[] = []
afterEach(() => {
  for (const view of mounted.splice(0)) view.unmount()
})

it('mit Git: Lokal, Ordner mit übergeordnetem Pfad, Branch, Repository, vier Worktrees und der Rest dahinter', async () => {
  const { wrapper, rows } = await setup({ instructions: ['AGENTS.md', null] })
  mounted.push(wrapper)
  const text = wrapper.text()
  expect(text).toContain('Lokal')
  expect(rows('folder')[0]!.text()).toBe('Minimap · C:/p')
  expect(rows('branch')[0]!.text()).toBe('main')
  expect(rows('repository')[0]!.text()).toBe('MichaelKayos/Minimap')
  expect(rows('worktree').map((row) => row.text())).toEqual(['afeature/a', 'bfeature/b', 'cfeature/c', 'dfeature/d'])
  await wrapper.get('.more').trigger('click')
  expect(rows('worktree')).toHaveLength(5)
  expect(wrapper.get('.more').text()).toBe('Weniger anzeigen')
  expect(rows('instructions')[0]!.text()).toBe('AnweisungenAGENTS.md')
  expect(rows('memory')[0]!.text()).toBe('Gedächtnis')
})

it('ohne Git: weder Branch noch Repository noch Worktrees', async () => {
  const { wrapper, rows } = await setup({ git: false })
  mounted.push(wrapper)
  expect(rows('folder')).toHaveLength(1)
  expect(rows('branch')).toHaveLength(0)
  expect(rows('repository')).toHaveLength(0)
  expect(rows('worktree')).toHaveLength(0)
})

it('im Worktree: dessen Ordner und Branch oben, der Hauptordner in der Liste', async () => {
  const { wrapper, rows } = await setup({ cwd: root + '/.wt/b' })
  mounted.push(wrapper)
  expect(rows('folder')[0]!.text()).toBe('b · C:/p/Minimap/.wt')
  expect(rows('branch')[0]!.text()).toBe('feature/b')
  expect(rows('worktree')[0]!.text()).toBe('Minimapmain')
  expect(rows('worktree').map((row) => row.text())).not.toContain('bfeature/b')
})

it('Anweisungen: CLAUDE.md, wenn AGENTS.md fehlt, im Ordner der Session', async () => {
  const { wrapper, rows, existingFiles } = await setup({
    cwd: root + '/.wt/a',
    instructions: [null, '.wt/a/CLAUDE.md']
  })
  mounted.push(wrapper)
  expect(existingFiles).toHaveBeenLastCalledWith(['.wt/a/AGENTS.md', '.wt/a/CLAUDE.md'])
  expect(rows('instructions')[0]!.text()).toBe('AnweisungenCLAUDE.md')
  const show = vi.spyOn(useViewStore(), 'showFile').mockResolvedValue(true)
  await rows('instructions')[0]!.trigger('click')
  await flushPromises()
  expect(show).toHaveBeenCalledWith('.wt/a/CLAUDE.md', undefined)
})

it('Hinzufügen öffnet eine neue AGENTS.md, ohne etwas zu schreiben', async () => {
  const { wrapper, api } = await setup({ cwd: root + '/.wt/a' })
  mounted.push(wrapper)
  const show = vi.spyOn(useViewStore(), 'showFile').mockResolvedValue(true)
  await wrapper.get('.add').trigger('click')
  await flushPromises()
  expect(useEditingStore().isNewFile('.wt/a/AGENTS.md')).toBe(true)
  expect(show).toHaveBeenCalledWith('.wt/a/AGENTS.md', undefined)
  expect(api.preview.save).not.toHaveBeenCalled()
})

it('Codex: keine Zeile Gedächtnis', async () => {
  const { wrapper, rows, place } = await setup({ providerId: 'codex', memory: false })
  mounted.push(wrapper)
  expect(place).toHaveBeenCalled()
  expect(rows('memory')).toHaveLength(0)
})

it('Zeilen öffnen ihr Ziel: Ordner im Dateibaum, Branch in der Git-Leiste, Repository im Browser, Gedächtnis', async () => {
  const { wrapper, rows, openExternal, openMemory } = await setup({ cwd: root + '/.wt/b' })
  mounted.push(wrapper)
  const reveal = vi.spyOn(useExplorerStore(), 'showEntry').mockImplementation(() => {})
  await rows('folder')[0]!.trigger('click')
  expect(reveal).toHaveBeenLastCalledWith('.wt/b', true)
  await rows('worktree')[0]!.trigger('click')
  expect(reveal).toHaveBeenLastCalledWith('', true)
  await rows('branch')[0]!.trigger('click')
  await flushPromises()
  expect(useDrawerStore().rightContent).toBe('git')
  await rows('repository')[0]!.trigger('click')
  expect(openExternal).toHaveBeenCalledWith({ url: 'https://github.com/MichaelKayos/Minimap' })
  openMemory.mockResolvedValueOnce({ reason: 'unavailable' })
  await rows('memory')[0]!.trigger('click')
  await flushPromises()
  expect(openMemory).toHaveBeenCalledWith('027b2e9a-bffc-4d8c-89e2-10665685212b')
  expect(rows('memory')[0]!.text()).toContain('Nicht geöffnet')
})

it('Dateien: aus dem Umfang „Session“, mit Statuswort und Zeilen; gelöschte öffnen nicht', async () => {
  const { wrapper, changes } = await setup({
    files: [
      changed('src/alt.ts', 'deleted', [], ['a', 'b']),
      changed('src/neu.ts', 'added', ['x', 'y', 'z']),
      changed('README.md', 'modified', ['b'], ['a'])
    ]
  })
  mounted.push(wrapper)
  expect(changes).toHaveBeenCalledWith({ sessionId: '027b2e9a-bffc-4d8c-89e2-10665685212b', scope: 'session' })
  const files = wrapper.findAll('.file')
  expect(files.map((row) => row.text())).toEqual([
    'neu.ts · srcHinzugefügt+3 −0',
    'README.mdGeändert+1 −1',
    'alt.ts · srcGelöscht+0 −2'
  ])
  expect(files[2]!.attributes('disabled')).toBeDefined()
  const show = vi.spyOn(useViewStore(), 'showFile').mockResolvedValue(true)
  await files[0]!.trigger('click')
  await flushPromises()
  expect(show).toHaveBeenCalledWith('src/neu.ts', undefined)
})

it('ohne Dateien kein Abschnitt Dateien', async () => {
  const { wrapper } = await setup()
  mounted.push(wrapper)
  expect(wrapper.find('#files-heading').exists()).toBe(false)
  expect(wrapper.find('.file').exists()).toBe(false)
})
