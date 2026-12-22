import { it, expect, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createFakeApi } from '@tests/unit/fake-api'
import { mountWithApp } from '@tests/unit/mount'
import { contract } from '@src/shared/contract'
import { useGitActionsStore } from '@src/renderer/src/stores/git-actions'
import { useGitWorkingStore } from '@src/renderer/src/stores/git-working'
import GitConflictEditor from '@src/renderer/src/components/git-review/GitConflictEditor.vue'
import GitRebasePlan from '@src/renderer/src/components/git-review/GitRebasePlan.vue'
import GitCenterOrigins from '@src/renderer/src/components/git-review/GitCenterOrigins.vue'
import { useWorkContextsStore } from '@src/renderer/src/stores/work-contexts'
import { usePullRequestsStore } from '@src/renderer/src/stores/pull-requests'
const head = 'a'.repeat(40)
const older = 'b'.repeat(40)
const base = 'c'.repeat(40)
const commit = { subject: 'Karte', author: 'Ada', time: 1700000000000, refs: [], merged: null }
function setup() {
  const api = createFakeApi()
  const pinia = createPinia()
  setActivePinia(pinia)
  const working = useGitWorkingStore()
  working.read = { kind: 'read', state: { head, branch: 'main', upstream: null, changes: [] } }
  const run = vi.spyOn(useGitActionsStore(), 'run').mockResolvedValue({ ok: true })
  api.answer(contract.gitBar.history, () => ({
    ok: true,
    line: [
      { ...commit, hash: head, parents: [older] },
      { ...commit, hash: older, parents: [base] }
    ],
    more: false
  }))
  return { api, pinia, working, run }
}
it('liest die Herkunft erst beim Aufklappen und lädt dabei keine entfernten Daten', async () => {
  const { api, pinia } = setup()
  const contexts = vi.spyOn(useWorkContextsStore(), 'load').mockResolvedValue([])
  const prs = vi.spyOn(usePullRequestsStore(), 'load').mockResolvedValue(undefined)
  const { wrapper } = mountWithApp(GitCenterOrigins, { api, pinia, props: { hash: head } })
  const panel = wrapper.get('details')
  await panel.trigger('toggle')
  expect(contexts).not.toHaveBeenCalled()
  panel.element.open = true
  await panel.trigger('toggle')
  await flushPromises()
  expect(contexts).toHaveBeenCalled()
  expect(prs).toHaveBeenCalled()
  expect(wrapper.get('p').text()).toBeTruthy()
})
it('zeigt den lokalen Bereich, ändert die Reihenfolge und übergibt den bestätigten Plan', async () => {
  const { api, pinia, run } = setup()
  api.answer(contract.gitBar.inspect, () => ({ ok: true, text: '', truncated: false }))
  const { wrapper } = mountWithApp(GitRebasePlan, { api, pinia, props: { hash: older } })
  await flushPromises()
  expect(wrapper.findAll('li')).toHaveLength(2)
  expect(wrapper.get('.primary').attributes('disabled')).toBeDefined()
  await wrapper.findAll('li button')[1]!.trigger('click')
  await wrapper.get('li select').setValue('reword')
  await wrapper.get('textarea').setValue('Titel')
  await wrapper.get('.primary').trigger('click')
  await flushPromises()
  expect(run.mock.calls[0]?.[0]).toMatchObject({
    kind: 'interactive-rebase',
    edit: { base, head, rows: [{ hash: head, message: 'Titel' }, { hash: older }] }
  })
  expect(wrapper.emitted('done')).toHaveLength(1)
})
it('sperrt den Plan bei bekannter Veröffentlichung', async () => {
  const { api, pinia, run } = setup()
  api.answer(contract.gitBar.inspect, () => ({ ok: true, text: 'refs/remotes/origin/main', truncated: false }))
  const { wrapper } = mountWithApp(GitRebasePlan, { api, pinia, props: { hash: head } })
  await flushPromises()
  expect(wrapper.get('[role=alert]').text()).toBeTruthy()
  expect(wrapper.get('.primary').attributes('disabled')).toBeDefined()
  expect(run).not.toHaveBeenCalled()
})
it('löst den Block auf, erhält den Entwurf bei Ablehnung und schreibt erst auf Wunsch', async () => {
  const { api, pinia, run, working } = setup()
  const before = '<<<<<<< links\nA\n||||||| alt\nB\n=======\nC\n>>>>>>> rechts\n'
  api.answer(contract.gitBar.inspect, (query) => ({
    ok: true,
    text: query.kind === 'working' ? before : 'index',
    truncated: false
  }))
  vi.spyOn(working, 'load').mockResolvedValue(undefined)
  run.mockResolvedValueOnce({ ok: false, reason: 'refused' })
  const { wrapper } = mountWithApp(GitConflictEditor, { api, pinia, props: { path: 'app.ts' } })
  await flushPromises()
  expect(wrapper.get('.primary').attributes('disabled')).toBeDefined()
  await wrapper.get('article > button').trigger('click')
  expect(wrapper.get('textarea').element.value).toBe('A\nC\n')
  await wrapper.get('.primary').trigger('click')
  await flushPromises()
  expect(wrapper.get('[role=alert]').text()).toBeTruthy()
  await wrapper.get('textarea').setValue('D\n')
  await wrapper.get('.primary').trigger('click')
  await flushPromises()
  expect(run).toHaveBeenLastCalledWith({
    kind: 'resolve-file',
    resolution: { path: 'app.ts', index: 'index', before, after: 'D\n' }
  })
  expect(wrapper.find('textarea').exists()).toBe(false)
})
