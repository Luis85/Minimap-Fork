import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import { contract } from '@src/shared/contract'
import { settingDefaults } from '@src/shared/settings'
import type { LineCommit } from '@src/shared/git/history'
import { useEnvironmentStore } from '@src/renderer/src/stores/environment'
import { useSettingsStore } from '@src/renderer/src/stores/settings'
import { useViewStore } from '@src/renderer/src/stores/view'
import GitBar from '@src/renderer/src/components/git-bar/GitBar.vue'

vi.mock('@src/renderer/src/errors/report-error', () => ({ reportError: vi.fn() }))

const FOLDER = '/projekte/demo'
const hash = (name: string) => name.padEnd(40, 'a')
const commit = (name: string, parents: string[], subject = name) => ({
  hash: hash(name),
  parents: parents.map(hash),
  author: 'Ada',
  time: 1_796_900_000_000,
  subject,
  refs: [] as string[]
})
const line: LineCommit[] = [
  { ...commit('d', ['m']), refs: ['main', 'origin/main'], merged: null },
  {
    ...commit('m', ['c', 'b'], 'Merge pull request #7 from ada/karte'),
    merged: { commits: [commit('b', ['c'], 'Karte zeichnen')], count: 1 }
  },
  { ...commit('c', []), merged: null }
]

let unmount: (() => void) | undefined
afterEach(() => {
  unmount?.()
  unmount = undefined
})

async function mountBar(options: { working?: 'no-repo' } = {}) {
  const pinia = createPinia()
  setActivePinia(pinia)
  useEnvironmentStore().environment = { name: 'demo', path: FOLDER }
  const mounted = mountWithApp(GitBar, { pinia })
  const { api } = mounted
  unmount = () => mounted.wrapper.unmount()
  api.answer(contract.settings.all, () => ({
    ...settingDefaults(),
    gitBar: { [FOLDER]: { open: true, width: null, firstParent: false, collapsed: [] } }
  }))
  useSettingsStore().follow()
  api.answer(contract.gitBar.workingState, () =>
    options.working
      ? { ok: false, reason: options.working }
      : {
          ok: true,
          head: hash('d'),
          branch: 'main',
          upstream: 'origin/main',
          changes: [
            {
              path: 'src/a.ts',
              from: null,
              change: 'modified',
              staging: 'unstaged',
              staged: null,
              unstaged: { added: 2, deleted: 1 }
            },
            { path: 'neu.txt', from: null, change: 'untracked', staging: 'unstaged', staged: null, unstaged: null }
          ]
        }
  )
  api.answer(contract.gitBar.history, () => ({ ok: true, line, more: false }))
  api.answer(contract.gitBar.commit, ({ hash: wanted }) => ({
    ok: true,
    ...commit('b', ['c'], 'Karte zeichnen'),
    hash: wanted,
    body: 'Mit Text',
    files: [{ path: 'karte.md', from: null, change: 'added', added: 4, deleted: 0 }],
    fileCount: 1
  }))
  // Die Leiste liest beim Einhängen; die Antworten oben gelten erst ab jetzt.
  mounted.wrapper.unmount()
  const again = mountWithApp(GitBar, { pinia, api })
  unmount = () => again.wrapper.unmount()
  await flushPromises()
  return { wrapper: again.wrapper, api }
}

describe('GitBar (git/06)', () => {
  it('zeigt Kopf, Änderungen und den Verlauf mit aufgeklapptem Merge', async () => {
    const { wrapper } = await mountBar()
    expect(wrapper.get('.git-head').text()).toContain('main')
    expect(wrapper.get('.git-head .sub').text()).toContain('origin/main')
    const files = wrapper.findAll('.files-unstaged .file-row')
    expect(files.map((row) => row.text())).toEqual(['Mgeänderta.tssrc+2 −1', 'Unicht verfolgtneu.txt'])
    const subjects = wrapper.findAll('.commit .subject').map((row) => row.text())
    expect(subjects).toEqual(['d', '#7 karte', 'Karte zeichnen', 'c'])
    expect(wrapper.get('.commit .ref').text()).toBe('origin/main')
    expect(wrapper.get('.fold').attributes('aria-expanded')).toBe('true')
    expect(wrapper.get('.git-bar').attributes('aria-label')).toBe('Git')
  })

  it('„Nur Branch-Linie“ zeigt nur erste Eltern und merkt es; „+n“ klappt einen Merge einzeln auf', async () => {
    const { wrapper, api } = await mountBar()
    const toggle = wrapper.get('.view-toggle')
    expect(toggle.attributes('aria-pressed')).toBe('false')
    await toggle.trigger('click')
    expect(api.settings.set).toHaveBeenCalledWith({
      key: 'gitBar',
      value: { [FOLDER]: { open: true, width: null, firstParent: true, collapsed: [] } }
    })
    expect(wrapper.get('.view-toggle').attributes('aria-pressed')).toBe('true')
    expect(wrapper.findAll('.commit .subject').map((row) => row.text())).toEqual(['d', '#7 karte', 'c'])
    await wrapper.get('.fold').trigger('click')
    expect(wrapper.findAll('.commit .subject')).toHaveLength(4)
  })

  it('ein Klick auf einen Commit zeigt seine Details; eine Datei öffnet ihren Diff im Feld', async () => {
    const { wrapper } = await mountBar()
    const view = useViewStore()
    const open = vi.spyOn(view, 'open').mockResolvedValue(true)
    await wrapper.findAll('.commit-row')[2]!.trigger('click')
    await flushPromises()
    const details = wrapper.get('.details')
    expect(details.text()).toContain('Mit Text')
    expect(details.text()).toContain('Ada')
    expect(details.text()).toContain('1 Datei')
    await details.get('.file-row').trigger('click')
    expect(open).toHaveBeenCalledWith({
      kind: 'gitDiff',
      target: { kind: 'commit', hash: hash('b'), path: 'karte.md', from: null }
    })
    await wrapper.findAll('.files-unstaged .file-row')[0]!.trigger('click')
    expect(open).toHaveBeenLastCalledWith({
      kind: 'gitDiff',
      target: { kind: 'unstaged', path: 'src/a.ts', from: null }
    })
  })

  it('ohne Repo sagt sie es als Wort, ohne Verlauf und ohne Commit-Feld', async () => {
    const { wrapper } = await mountBar({ working: 'no-repo' })
    expect(wrapper.get('.git-empty').text()).toBe('Kein Git-Repository')
    expect(wrapper.find('.commits').exists()).toBe(false)
    expect(wrapper.find('.commit-dock').exists()).toBe(false)
  })

  it('zeigt das Commit-Feld fest unten, sobald ein Repo gelesen ist', async () => {
    const { wrapper } = await mountBar()
    expect(wrapper.find('.commit-dock').exists()).toBe(true)
  })

  it('✕ schließt die Leiste und merkt es', async () => {
    const { wrapper, api } = await mountBar()
    await wrapper.get('.git-head .close').trigger('click')
    expect(api.settings.set).toHaveBeenLastCalledWith({
      key: 'gitBar',
      value: { [FOLDER]: { open: false, width: null, firstParent: false, collapsed: [] } }
    })
  })
})
