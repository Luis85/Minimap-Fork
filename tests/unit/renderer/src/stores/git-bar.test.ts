import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fakeApi } from '../../../api-module'
import type { FakeApi } from '../../../fake-api'
import { contract } from '@src/shared/contract'
import { useEnvironmentStore } from '@src/renderer/src/stores/environment'
import { useGitBarStore } from '@src/renderer/src/stores/git-bar'
import { useGitHistoryStore } from '@src/renderer/src/stores/git-history'
import { useGitWorkingStore } from '@src/renderer/src/stores/git-working'

vi.mock('@src/renderer/src/errors/report-error', () => ({ reportError: vi.fn() }))

const FOLDER = '/projekte/demo'
let api: FakeApi
beforeEach(() => {
  api = fakeApi()
  setActivePinia(createPinia())
  useEnvironmentStore().environment = { name: 'demo', path: FOLDER }
})
afterEach(() => vi.useRealTimers())

describe('Rahmen der Git-Leiste (git/06)', () => {
  it('merkt Breite je Ordner in den Grenzen; Tastenschritte erst nach einer Pause', () => {
    vi.useFakeTimers()
    const bar = useGitBarStore()
    expect(bar.width).toBe(320)
    bar.save(1000)
    expect(api.settings.set).toHaveBeenLastCalledWith({
      key: 'gitBar',
      value: { [FOLDER]: { open: false, width: 560, firstParent: false, collapsed: [] } }
    })
    bar.saveSoon(100)
    expect(bar.width).toBe(240)
    expect(api.settings.set).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(400)
    expect(api.settings.set).toHaveBeenCalledTimes(2)
  })

  it('klappt Abschnitte je Ordner zu und auf', () => {
    const bar = useGitBarStore()
    bar.toggleSection('changes')
    expect(bar.collapsed).toEqual(['changes'])
    bar.toggleSection('changes')
    expect(bar.collapsed).toEqual([])
  })

  it('ohne Umgebung merkt sie nichts', () => {
    useEnvironmentStore().environment = null
    useGitBarStore().toggle()
    expect(api.settings.set).not.toHaveBeenCalled()
  })
})

describe('Verlauf und Änderungen der Git-Leiste (git/06)', () => {
  it('„Ältere laden“ fragt eine Seite mehr; ein Fehler wird zum Grund', async () => {
    api.answer(contract.gitBar.history, () => ({ ok: true, line: [], more: true }))
    const history = useGitHistoryStore()
    await history.loadMore()
    expect(api.gitBar.history).toHaveBeenLastCalledWith({ count: 200 })
    expect(history.read).toEqual({ kind: 'read', history: { ok: true, line: [], more: true } })
    api.answer(contract.gitBar.history, () => ({ ok: false, reason: 'git' }))
    await history.load()
    expect(history.read).toEqual({ kind: 'failed', reason: 'git' })
    history.clear()
    expect(history.count).toBe(100)
  })

  it('„+n“ merkt sich gekippte Merges bis zum Wechsel der Ansicht; ein zweiter Klick schließt die Details', async () => {
    api.answer(contract.gitBar.commit, () => ({ ok: false, reason: 'git' }))
    const history = useGitHistoryStore()
    history.toggleMerge('a')
    expect([...history.flipped]).toEqual(['a'])
    history.toggleMerge('a')
    history.toggleMerge('b')
    history.resetMerges()
    expect(history.flipped.size).toBe(0)
    const hash = 'c'.repeat(40)
    await history.toggleCommit(hash)
    expect(history.selected).toEqual({ hash, read: { kind: 'failed', reason: 'git' } })
    await history.toggleCommit(hash)
    expect(history.selected).toBeUndefined()
  })

  it('ein Abbruch beim Lesen der Änderungen wird „git“', async () => {
    api.gitBar.workingState.mockRejectedValueOnce(new Error('weg'))
    const working = useGitWorkingStore()
    await working.load()
    expect(working.read).toEqual({ kind: 'failed', reason: 'git' })
    working.clear()
    expect(working.read).toEqual({ kind: 'reading' })
  })
})
