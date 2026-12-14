import { createPinia, setActivePinia } from 'pinia'
import { expect, it } from 'vitest'
import { useGitBranchesStore } from '@src/renderer/src/stores/git-branches'
import { useNoticesStore } from '@src/renderer/src/stores/notices'
import { fakeApi } from '../../../api-module'

function setup() {
  setActivePinia(createPinia())
  const api = fakeApi()
  const main = { name: 'main', subject: 'Initial', time: 1700000000000, author: 'Ada' }
  api.gitBar.branches.mockResolvedValue({ ok: true, local: [], remote: [main], defaultRemote: null })
  api.gitActions.run.mockResolvedValue({ ok: false, reason: 'failed' })
  return { api, main, store: useGitBranchesStore() }
}

it('P1-A: Keine Freigabe zum Wechseln, wenn sich die Belegung nicht ermitteln lässt', async () => {
  const { api, store } = setup()
  api.gitActions.sessionsInFolder.mockRejectedValue(new Error('Verbindung verloren'))
  await store.switchBranch('neben')
  expect(api.gitActions.run).not.toHaveBeenCalled()
  expect(useNoticesStore().items[0]).toMatchObject({ tone: 'error', text: expect.stringContaining('Belegung') })
})

it('P1-A: Unbekannte Belegung vom Hauptprozess blockiert und meldet den Grund', async () => {
  const { api, store } = setup()
  api.gitActions.sessionsInFolder.mockResolvedValue(null)
  await store.switchBranch('neben')
  expect(api.gitActions.run).not.toHaveBeenCalled()
  expect(useNoticesStore().items[0]).toMatchObject({ tone: 'error', text: expect.stringContaining('Belegung') })
})
