import { beforeEach, describe, it, expect, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useFakeApi } from '../../../api-module'
import { createFakeApi, type FakeApi } from '../../../fake-api'
import { contract } from '@src/shared/contract'
import { usePersonalTargetStore } from '@src/renderer/src/stores/personal-target'
import { useEnvironmentStore } from '@src/renderer/src/stores/environment'
import { useDialogsStore } from '@src/renderer/src/stores/dialogs'
import { useSettingsStore } from '@src/renderer/src/stores/settings'
import type { PersonalTarget } from '@src/shared/pull-requests'

const root = '/umgebung'
const path = '/kopie'
const contextId = '7d444840-9dc0-41e8-a0e4-6c3b2b4b6f11'
const target: PersonalTarget = {
  username: 'me',
  sync: 'current',
  pr: {
    id: 'local',
    title: 'Privat',
    description: '',
    contextId,
    branch: 'workspaces/me',
    base: 'main',
    worktree: path,
    github: null,
    owner: null,
    stage: 'ideation',
    local: true,
    closed: false,
    merged: false,
    blockers: [],
    tickets: [],
    notes: [],
    favorite: false,
    approval: null
  }
}
let api: FakeApi
beforeEach(() => {
  api = useFakeApi(createFakeApi({ host: { id: 'linux' } }))
  setActivePinia(createPinia())
  useEnvironmentStore().environment = { path: root, name: 'umgebung' }
})
describe('Persönliche Arbeitskopie', () => {
  it('bündelt gleichzeitige Anfragen und prüft vor einem neuen Start erneut', async () => {
    const query = vi.fn(() => ({ value: target }))
    api.answer(contract.pullRequests.personal, query)
    const store = usePersonalTargetStore()
    await Promise.all([store.refresh(), store.refresh()])
    expect(query).toHaveBeenCalledTimes(1)
    expect(await store.destination()).toMatchObject({ path, contextId })
    expect(query).toHaveBeenCalledTimes(2)
  })
  it('bewahrt explizite Ziele ohne neue Abfrage', async () => {
    const query = vi.fn(() => ({ value: target }))
    api.answer(contract.pullRequests.personal, query)
    const store = usePersonalTargetStore()
    expect(await store.destination('/wahl')).toMatchObject({ path: '/wahl' })
    expect(query).not.toHaveBeenCalled()
  })
  it('blockiert bei einem Fehler, erhält aber das Verhalten ohne Git', async () => {
    const store = usePersonalTargetStore()
    api.answer(contract.pullRequests.personal, () => ({ reason: 'busy' }))
    expect(await store.destination()).toBeNull()
    api.answer(contract.pullRequests.personal, () => ({ reason: 'unsupported' }))
    expect(await store.destination()).toBeUndefined()
  })
  it('fragt bei eigener Arbeit und startet nach Abbruch nicht in main', async () => {
    api.answer(contract.pullRequests.personal, () => ({ value: { ...target, sync: 'diverged' } }))
    const store = usePersonalTargetStore()
    const ask = vi.spyOn(useDialogsStore(), 'confirm').mockResolvedValueOnce(false).mockResolvedValueOnce(true)
    expect(await store.destination()).toBeNull()
    expect(await store.destination()).toMatchObject({ path, contextId })
    expect(ask).toHaveBeenCalledTimes(2)
  })
  it('ruft abgeschaltete Erweiterungen nicht auf', async () => {
    const query = vi.fn(() => ({ value: target }))
    api.answer(contract.pullRequests.personal, query)
    useSettingsStore().values.disabledPlugins = ['pull-requests']
    expect(await usePersonalTargetStore().destination()).toBeUndefined()
    expect(query).not.toHaveBeenCalled()
  })
})
