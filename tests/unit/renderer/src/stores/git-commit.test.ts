import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fakeApi } from '../../../api-module'
import type { FakeApi } from '../../../fake-api'
import type { GitAction } from '@src/shared/git/git-actions'
import { useDialogsStore } from '@src/renderer/src/stores/dialogs'
import { useGitCheckoutStore } from '@src/renderer/src/stores/git-checkout'
import { useGitCommitStore } from '@src/renderer/src/stores/git-commit'
import { useGitHistoryStore } from '@src/renderer/src/stores/git-history'

vi.mock('@src/renderer/src/errors/report-error', () => ({ reportError: vi.fn() }))

let api: FakeApi
beforeEach(() => {
  api = fakeApi()
  setActivePinia(createPinia())
  api.gitActions.run.mockResolvedValue({ ok: true })
  api.gitBar.workingState.mockResolvedValue({
    ok: true,
    head: null,
    branch: 'main',
    upstream: 'origin/main',
    changes: []
  })
  api.gitBar.history.mockResolvedValue({ ok: true, line: [], more: false })
  api.gitBar.syncInfo.mockResolvedValue({ ok: true, fetchedAt: null, remotes: ['origin'] })
})

const actions = (): GitAction[] => api.gitActions.run.mock.calls.map(([{ action }]) => action)
const pushed = { changes: 0, conflicts: 0, ahead: 0, behind: 0, operation: null }

describe('Vormerken und Commit (git-integration/05)', () => {
  it('＋ und − laufen ohne Rückfrage und lesen „Änderungen“ neu; ohne Pfade nichts', async () => {
    const store = useGitCommitStore()
    expect(await store.stage(['a.txt'])).toBe(true)
    expect(await store.unstage(['b.txt', 'alt.txt'])).toBe(true)
    expect(await store.stage([])).toBe(false)
    expect(actions()).toEqual([
      { kind: 'stage', paths: ['a.txt'] },
      { kind: 'unstage', paths: ['b.txt', 'alt.txt'] }
    ])
    expect(api.gitBar.workingState).toHaveBeenCalledTimes(2)
    expect(api.gitBar.history).not.toHaveBeenCalled()
  })

  it('Commit nimmt die Nachricht ohne Rand, leert danach das Feld und liest den Verlauf neu', async () => {
    const store = useGitCommitStore()
    store.message = '  Leiste: Commit-Feld \n'
    expect(await store.commit()).toBe(true)
    expect(actions()).toEqual([{ kind: 'commit', message: 'Leiste: Commit-Feld' }])
    expect(store.message).toBe('')
    expect(api.gitBar.history).toHaveBeenCalled()
  })

  it('ein gescheiterter Commit behält die Nachricht und nennt den Grund', async () => {
    const store = useGitCommitStore()
    api.gitActions.run.mockResolvedValue({ ok: false, reason: 'failed', gitMessage: 'nothing to commit' })
    store.message = 'Text'
    expect(await store.commit()).toBe(false)
    expect(store.message).toBe('Text')
    expect(store.failure).toEqual({ step: 'commit', reason: 'failed', gitMessage: 'nothing to commit' })
    store.message = '   '
    expect(await store.commit()).toBe(false)
    expect(api.gitActions.run).toHaveBeenCalledTimes(1)
  })

  it('„Commit & Push“: Push nur nach gelungenem Commit; scheitert er, bleibt der Commit und der Grund steht da', async () => {
    const store = useGitCommitStore()
    const dialogs = useDialogsStore()
    api.gitActions.run.mockResolvedValueOnce({ ok: true }).mockResolvedValueOnce({ ok: false, reason: 'rejected' })
    store.message = 'Fix'
    const pending = store.commitAndPush()
    await flushPromises()
    expect(dialogs.question).toMatchObject({ title: 'Push abgewiesen', action: 'Force Push' })
    dialogs.answer(false)
    expect(await pending).toBe(false)
    expect(actions()).toEqual([{ kind: 'commit', message: 'Fix' }, { kind: 'push' }])
    expect(store.message).toBe('')
    expect(store.failure).toMatchObject({ step: 'push', reason: 'rejected' })
    api.gitActions.run.mockResolvedValueOnce({ ok: false, reason: 'busy' })
    store.message = 'Noch einer'
    expect(await store.commitAndPush()).toBe(false)
    expect(actions()).toHaveLength(3)
  })

  it('Amend ohne Upstream fragt nicht; ohne Nachricht bleibt die alte', async () => {
    const store = useGitCommitStore()
    const confirm = vi.spyOn(useDialogsStore(), 'confirm')
    useGitCheckoutStore().checkout = { ...pushed, ahead: null, behind: null }
    expect(await store.amend()).toBe(true)
    store.message = 'Neu'
    expect(await store.amend()).toBe(true)
    expect(actions()).toEqual([{ kind: 'amend' }, { kind: 'amend', message: 'Neu' }])
    expect(confirm).not.toHaveBeenCalled()
    expect(store.message).toBe('')
  })

  it('Amend auf einem gepushten Commit fragt vorher und nennt „Force Push“; Nein ändert nichts', async () => {
    const store = useGitCommitStore()
    useGitCheckoutStore().checkout = pushed
    api.gitBar.history.mockResolvedValue({
      ok: true,
      line: [{ hash: 'a'.repeat(40), parents: [], author: 'Ada', time: 1, subject: 'Karte', refs: [], merged: null }],
      more: false
    })
    await useGitHistoryStore().load()
    const dialogs = useDialogsStore()
    const answered = store.amend()
    await flushPromises()
    expect(dialogs.question).toMatchObject({
      title: 'Gepushten Commit ändern?',
      body: '„Karte“ ist schon auf dem Remote. Danach geht Push nur als „Force Push“.',
      action: 'Commit ändern',
      destructive: true
    })
    dialogs.answer(false)
    expect(await answered).toBe(false)
    expect(api.gitActions.run).not.toHaveBeenCalled()
    const again = store.amend()
    await flushPromises()
    dialogs.answer(true)
    expect(await again).toBe(true)
    expect(actions()).toEqual([{ kind: 'amend' }])
  })
})
