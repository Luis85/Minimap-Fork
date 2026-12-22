import { flushPromises } from '@vue/test-utils'
import { describe, it, expect, vi } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import { createFakeApi } from '@tests/unit/fake-api'
import { contract } from '@src/shared/contract'
import { pullRequests } from '@src/shared/contract/pull-requests'
import { usePullRequestsStore } from '@src/renderer/src/stores/pull-requests'
import GitControlCenter from '@src/renderer/src/components/git-review/GitControlCenter.vue'
import GitBar from '@src/renderer/src/components/git-bar/GitBar.vue'
import { useViewStore } from '@src/renderer/src/stores/view'
import { useSettingsStore } from '@src/renderer/src/stores/settings'
const hash = 'a'.repeat(40)
const commit = { hash, subject: 'Karte', author: 'Ada', parents: [], time: 1700000000000, refs: ['main'] }
function repository() {
  const api = createFakeApi()
  api.answer(contract.gitBar.inspect, () => ({ ok: true, text: 'refs/heads/main\nrefs/tags/v1\n', truncated: false }))
  api.answer(contract.gitBar.stashes, () => ({ ok: true, stashes: [] }))
  api.answer(contract.gitBar.workingState, () => ({
    ok: true,
    head: hash,
    branch: 'main',
    upstream: null,
    changes: [
      {
        path: 'app.ts',
        from: null,
        change: 'modified',
        staging: 'partly',
        staged: { added: 1, deleted: 0 },
        unstaged: { added: 2, deleted: 0 }
      }
    ]
  }))
  api.answer(contract.gitBar.history, () => ({ ok: true, line: [{ ...commit, merged: null }], more: false }))
  api.answer(contract.gitBar.branches, () => ({ ok: true, local: [], remote: [], defaultRemote: null }))
  api.answer(contract.gitBar.diff, () => ({ ok: true, patch: '', truncated: false }))
  api.answer(contract.gitBar.commit, () => ({
    ok: true,
    ...commit,
    body: 'Beschreibung',
    files: [{ path: 'app.ts', from: null, change: 'added', added: 1, deleted: 0 }],
    fileCount: 1
  }))
  return api
}
describe('Git-Kontrollzentrum', () => {
  it('teilt Arbeitskopie, Stashes und Branches mit der Leiste und behält sie nach deren Schließen', async () => {
    const api = repository()
    api.answer(contract.gitBar.syncInfo, () => ({ ok: true, fetchedAt: null, remotes: ['origin'] }))
    const center = mountWithApp(GitControlCenter, { api })
    await flushPromises()
    const bar = mountWithApp(GitBar, { api, pinia: center.pinia })
    await flushPromises()
    expect(api.gitBar.workingState).toHaveBeenCalledTimes(1)
    expect(api.gitBar.branches).toHaveBeenCalledTimes(1)
    expect(api.gitBar.stashes).toHaveBeenCalledTimes(1)
    bar.wrapper.unmount()
    await flushPromises()
    expect(center.wrapper.get('aside').text()).toContain('app.ts')
  })
  it('nutzt die PR-Liste des Projekts und gleicht GitHub erst nach dem ausdrücklichen Klick ab', async () => {
    const api = repository()
    const snapshot = { items: [], revision: 3, login: null, syncedAt: null, invalid: 0 }
    api.answer(pullRequests.list, () => ({ value: snapshot }))
    const change = vi.fn(() => ({ value: snapshot }))
    api.answer(pullRequests.change, change)
    const { wrapper } = mountWithApp(GitControlCenter, { api })
    await flushPromises()
    const requests = wrapper.get('details.requests')
    requests.element.setAttribute('open', '')
    await requests.trigger('toggle')
    await flushPromises()
    expect(usePullRequestsStore().snapshot).toEqual(snapshot)
    expect(change).not.toHaveBeenCalled()
    await requests.get('.commands button:last-child').trigger('click')
    expect(change).toHaveBeenCalledWith({ revision: 3, action: { kind: 'sync' } })
    useSettingsStore().values = { ...useSettingsStore().values, pluginSwitches: { 'pull-requests': 'off' } }
    await flushPromises()
    expect(wrapper.find('details.requests').exists()).toBe(false)
  })
  it('filtert nach einer Referenz und übergibt die Suchkriterien an Git, ohne auszuchecken', async () => {
    const { wrapper, api } = mountWithApp(GitControlCenter, { api: repository() })
    await flushPromises()
    expect(api.gitBar.history).toHaveBeenCalledWith(
      expect.objectContaining({ scope: expect.objectContaining({ ref: 'all' }) })
    )
    await wrapper.get('.filters select').setValue('refs/tags/v1')
    await flushPromises()
    await wrapper.get('[aria-label="Autor"]').setValue('Ada')
    await wrapper.get('.filters form:last-of-type').trigger('submit')
    await flushPromises()
    expect(api.gitBar.history).toHaveBeenLastCalledWith(
      expect.objectContaining({ scope: expect.objectContaining({ ref: 'refs/tags/v1', author: 'Ada' }) })
    )
    expect(api.gitActions.run).not.toHaveBeenCalled()
    expect(wrapper.get('header').text()).toContain('main')
  })
  it('zeigt den historischen Baum und die Zeilenherkunft aus demselben Commit', async () => {
    const api = repository()
    api.answer(contract.gitBar.inspect, (query) => ({
      ok: true,
      truncated: false,
      text: query.kind === 'tree' ? 'datei.txt\0' : 'Text'
    }))
    const { wrapper } = mountWithApp(GitControlCenter, { api })
    await flushPromises()
    await wrapper.get('[data-row]').trigger('click')
    await flushPromises()
    await wrapper.get('.inspector .commands button').trigger('click')
    await flushPromises()
    await wrapper.get('.paths button').trigger('click')
    await flushPromises()
    expect(api.gitBar.inspect).toHaveBeenLastCalledWith({ kind: 'file', path: 'datei.txt', hash })
    await wrapper.get('.toolbar [aria-pressed]').trigger('click')
    await flushPromises()
    expect(api.gitBar.inspect).toHaveBeenLastCalledWith({ kind: 'blame', path: 'datei.txt', hash })
  })
  it('öffnet die Seite aus der Leiste und blendet den Einstieg bei abgeschalteter Erweiterung aus', async () => {
    const api = repository()
    api.answer(contract.gitBar.stashes, () => ({ ok: true, stashes: [] }))
    api.answer(contract.gitBar.syncInfo, () => ({ ok: true, fetchedAt: null, remotes: ['origin'] }))
    const { wrapper } = mountWithApp(GitBar, { api })
    await flushPromises()
    expect(wrapper.get('.center-link').text()).toContain('Git-Kontrollzentrum')
    const settings = useSettingsStore()
    settings.values = { ...settings.values, pluginSwitches: { 'git-control-center': 'off' } }
    await flushPromises()
    expect(wrapper.find('.center-link').exists()).toBe(false)
    settings.values = { ...settings.values, pluginSwitches: {} }
    await flushPromises()
    await wrapper.get('.center-link').trigger('click')
    await flushPromises()
    expect(useViewStore().page).toBe('gitControlCenter')
  })
  it('trennt für denselben Pfad beide Vergleiche', async () => {
    const { wrapper, api } = mountWithApp(GitControlCenter, { api: repository() })
    await flushPromises()
    const files = wrapper.findAll('aside button[aria-pressed]')
    expect(files).toHaveLength(2)
    expect(files[0]!.text()).toContain('Vorgemerkt')
    expect(files[1]!.text()).toContain('Arbeitskopie')
    await files[0]!.trigger('click')
    expect(wrapper.text()).toContain('HEAD → Index')
    await files[1]!.trigger('click')
    expect(wrapper.text()).toContain('Index → Arbeitskopie')
    expect(api.gitBar.diff).toHaveBeenLastCalledWith({ kind: 'unstaged', path: 'app.ts', from: null })
  })
  it('liest nach einer Aktualisierung den gewählten Diff neu und schließt ihn, wenn die Änderung entfällt', async () => {
    const { wrapper, api } = mountWithApp(GitControlCenter, { api: repository() })
    await flushPromises()
    await wrapper.get('aside button').trigger('click')
    await flushPromises()
    const refresh = wrapper.get('header button:last-child')
    await refresh.trigger('click')
    await flushPromises()
    expect(api.gitBar.diff).toHaveBeenCalledTimes(2)
    api.answer(contract.gitBar.workingState, () => ({
      ok: true,
      head: hash,
      branch: 'main',
      upstream: null,
      changes: []
    }))
    await refresh.trigger('click')
    await flushPromises()
    expect(wrapper.find('.inspector .diff').exists()).toBe(false)
  })
  it('filtert lokal und öffnet Details ohne Branchwechsel', async () => {
    const { wrapper, api } = mountWithApp(GitControlCenter, { api: repository() })
    await flushPromises()
    const field = wrapper.get('input[type=search]')
    await field.setValue('unbekannt')
    expect(wrapper.text()).toContain('Keine Treffer')
    await field.setValue('ada')
    await wrapper.get('[data-row]').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Beschreibung')
    await wrapper.get('.file-row').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Leerer Baum → aaaaaaa')
    await field.setValue('unbekannt')
    expect(wrapper.text()).toContain('außerhalb des Filters')
    await wrapper.get('.inspector [role=status] button').trigger('click')
    expect(wrapper.get('[data-row]').attributes('aria-pressed')).toBe('true')
    expect(api.gitBar.history).toHaveBeenCalledTimes(1)
  })
  it('zeigt bei einem Lesefehler keinen sauberen Arbeitsordner', async () => {
    const api = repository()
    api.answer(contract.gitBar.workingState, () => ({ ok: false, reason: 'no-repo' }))
    const { wrapper } = mountWithApp(GitControlCenter, { api, language: 'en' })
    await flushPromises()
    expect(wrapper.get('[role=alert]').text()).toContain('Not a Git repository')
    expect(wrapper.get('[role=alert] button').text()).toBe('Try again')
    expect(wrapper.find('aside').exists()).toBe(false)
  })
})
