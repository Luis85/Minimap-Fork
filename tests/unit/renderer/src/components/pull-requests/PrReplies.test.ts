/** Eine positive Quittung gilt nur dem tatsächlich gesendeten Entwurf. */
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { expect, it, vi } from 'vitest'
import PrReplies from '@src/renderer/src/components/pull-requests/PrReplies.vue'
import { useEnvironmentStore } from '@src/renderer/src/stores/environment'
import { usePullRequestsStore } from '@src/renderer/src/stores/pull-requests'
import { pullRequests } from '@src/shared/contract/pull-requests'
import type { PrResult, PrSnapshot, PullRequest } from '@src/shared/pull-requests'
import { deferred } from '@tests/support/deferred'
import { fakeApi } from '@tests/unit/api-module'

const note = { text: 'Fehler', head: 'abc', createdAt: 100, resolved: false }
const pr: PullRequest = {
  ...{ id: 'csv', title: 'CSV', description: 'Export', stage: 'design', branch: 'csv', base: 'main' },
  ...{ assignees: [], worktree: null, contextId: null, platform: null, merged: false, closed: false },
  ...{ blockers: [], tickets: [], notes: [note], favorite: false, approval: null, local: true }
}
const text = 'Antwort'
const key = JSON.stringify(['reply', pr.id, note.createdAt])

async function send(notes = [note]) {
  const pinia = createPinia()
  setActivePinia(pinia)
  const folders = useEnvironmentStore()
  const store = usePullRequestsStore()
  const item = { ...pr, notes }
  const state: PrSnapshot = { items: [item], revision: 1, syncedAt: null, invalid: 0, login: null }
  const open = (name: string) => {
    folders.environment = { name, path: '/' + name }
    store.snapshot = state
    store.open(pr.id)
    return mount(PrReplies, { props: { pr: item, index: 0 }, global: { plugins: [pinia] } })
  }
  const response = deferred<PrResult<PrSnapshot>>()
  const change = vi.fn(() => response.promise)
  fakeApi().answer(pullRequests.change, change)
  const view = open('A')
  view.get('details').element.open = true
  await view.get('textarea').setValue(text)
  await view.get('form').trigger('submit')
  expect(change).toHaveBeenCalledOnce()
  const finish = async (result: PrResult<PrSnapshot> = { value: state }) => {
    response.resolve(result)
    await flushPromises()
  }
  return { view, open, store, finish }
}

it.each([true, false])('entfernt die bestätigte Antwort nur in A (Rückkehr vor Quittung: %s)', async (early) => {
  const { view, open, store, finish } = await send()
  view.unmount()
  const other = open('B')
  await other.get('textarea').setValue(text)
  if (!early) await finish()
  expect(other.get('textarea').element.value).toBe(text)
  other.unmount()
  const back = open('A')
  if (early) await finish()
  expect(store.drafts.has(key)).toBe(false)
  expect(back.get('textarea').element.value).toBe('')
  back.unmount()
  const again = open('B')
  expect(again.get('textarea').element.value).toBe(text)
  again.unmount()
})

it.each([text, 'Neue Antwort'])('behält nach erneutem Tippen die neue Eingabe „%s“', async (next) => {
  const { view, finish } = await send()
  await view.get('textarea').setValue('')
  await view.get('textarea').setValue(next)
  await finish()
  expect(view.get('textarea').element.value).toBe(next)
  view.unmount()
})

it('lässt die Antwort bei mehrdeutiger Zeit der Notiz stehen', async () => {
  const { view, finish } = await send([note, { ...note, text: 'Weitere Notiz' }])
  await finish()
  expect(view.get('textarea').element.value).toBe(text)
  view.unmount()
})

it.each([true, false])('räumt die unveränderte Antwort nur bei Erfolg weg (angenommen: %s)', async (accepted) => {
  const { view, finish } = await send()
  await finish(accepted ? undefined : { reason: 'stale' })
  expect(view.get('textarea').element.value).toBe(accepted ? '' : text)
  expect(view.find('[role=alert]').exists()).toBe(!accepted)
  view.unmount()
})

it('behält die nach der Rückkehr erneut verfasste gleichlautende Antwort', async () => {
  const { view, open, finish } = await send()
  view.unmount()
  open('B').unmount()
  const back = open('A')
  await back.get('textarea').setValue('')
  await back.get('textarea').setValue(text)
  await finish()
  expect(back.get('textarea').element.value).toBe(text)
  back.unmount()
})
