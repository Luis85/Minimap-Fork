import { flushPromises } from '@vue/test-utils'
import { describe, it, expect } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import { createFakeApi } from '@tests/unit/fake-api'
import { contract } from '@src/shared/contract'
import GitControlCenter from '@src/renderer/src/components/git-bar/GitControlCenter.vue'
const hash = 'a'.repeat(40)
const commit = { hash, subject: 'Karte', author: 'Ada', parents: [], time: 1700000000000, refs: ['main'] }
function repository() {
  const api = createFakeApi()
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
  it('trennt für denselben Pfad beide Vergleiche', async () => {
    const { wrapper, api } = mountWithApp(GitControlCenter, { api: repository() })
    await flushPromises()
    const files = wrapper.findAll('aside button')
    expect(files).toHaveLength(2)
    await files[0]!.trigger('click')
    expect(wrapper.text()).toContain('HEAD → Index')
    await files[1]!.trigger('click')
    expect(wrapper.text()).toContain('Index → Arbeitskopie')
    expect(api.gitBar.diff).toHaveBeenLastCalledWith({ kind: 'unstaged', path: 'app.ts', from: null })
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
    expect(api.gitBar.history).toHaveBeenCalledTimes(1)
  })
  it('zeigt bei einem Lesefehler keinen sauberen Arbeitsordner', async () => {
    const api = repository()
    api.answer(contract.gitBar.workingState, () => ({ ok: false, reason: 'no-repo' }))
    const { wrapper } = mountWithApp(GitControlCenter, { api, language: 'en' })
    await flushPromises()
    expect(wrapper.get('[role=alert]').text()).toBe('Not a Git repository')
    expect(wrapper.find('aside').exists()).toBe(false)
  })
})
