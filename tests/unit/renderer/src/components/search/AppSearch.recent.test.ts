import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { describe, expect, it, vi } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import { contract } from '@src/shared/contract'
import type { RecentItem } from '@src/shared/recent-items'
import { fakeApi } from '@tests/unit/api-module'
import { session, snapshot, ticket } from '@tests/unit/builders'
import { mountWithApp } from '@tests/unit/mount'
import AppSearch from '@src/renderer/src/components/search/AppSearch.vue'
import { useDialogsStore } from '@src/renderer/src/stores/dialogs'
import { useEnvironmentStore } from '@src/renderer/src/stores/environment'
import { useSessionsStore } from '@src/renderer/src/stores/sessions'
import { useStartupStore } from '@src/renderer/src/stores/startup'
import { useViewStore } from '@src/renderer/src/stores/view'
import { useWorkflowStateStore } from '@src/renderer/src/stores/workflow-state'

const opened = (kind: RecentItem['kind'], id: string, openedAt: number): RecentItem => ({ kind, id, openedAt })

/** Die Suche ohne Eingabe; der Hauptprozess nennt `items` als zuletzt verwendet. */
async function mountSearch({ items = [] as RecentItem[], inEnvironment = true } = {}) {
  const pinia = createPinia()
  setActivePinia(pinia)
  const api = fakeApi()
  api.answer(contract.recent.list, () => items)
  api.answer(contract.environments.recent, () => [
    { name: 'minimap', path: '/projekte/minimap', openedAt: 2 },
    { name: 'notizen', path: '/projekte/notizen', openedAt: 1 }
  ])
  useEnvironmentStore().environment = inEnvironment ? { name: 'Minimap', path: absolutePath('/repo') } : null
  useStartupStore().claude = { state: 'ok' }
  useSessionsStore().sessions = [session({ id: 's1', title: 'Suche bauen' })]
  useWorkflowStateStore().snapshot = snapshot({
    tickets: [ticket({ path: '.scratch/alpha/issues/05-zuletzt.md', title: 'Zuletzt verwendet', feature: 'alpha' })]
  })
  useDialogsStore().openAppSearch('all')
  const mounted = mountWithApp(AppSearch, { attach: true, pinia, props: { tab: 'all' }, api })
  await flushPromises()
  return mounted
}

type Mounted = Awaited<ReturnType<typeof mountSearch>>
const groupNames = ({ wrapper }: Mounted) => wrapper.findAll('.group-head > span').map((head) => head.text())
const optionNames = ({ wrapper }: Mounted) => wrapper.findAll('[role="option"] .name').map((name) => name.text())
const option = ({ wrapper }: Mounted, hit: string) => wrapper.get(`[data-hit="${hit}"]`)

describe('AppSearch: zuletzt verwendet (suche/05)', () => {
  it('zeigt unter den Schnellaktionen je Kategorie das zuletzt Geöffnete; Verschwundenes fällt still weg', async () => {
    const mounted = await mountSearch({
      items: [
        opened('file', 'docs/plan.md', 5),
        opened('session', 'gibt-es-nicht', 4),
        opened('ticket', '.scratch/alpha/issues/05-zuletzt.md', 3),
        opened('session', 's1', 2),
        opened('feature', 'alpha', 1),
        opened('action', 'save', 6)
      ]
    })
    expect(groupNames(mounted)).toEqual(['Schnellaktionen', 'Sessions', 'Tickets', 'Dateien'])
    expect(optionNames(mounted).slice(4)).toEqual(['Suche bauen', 'Zuletzt verwendet', 'Alpha', 'plan.md'])
    mounted.wrapper.unmount()
  })

  it('öffnet einen Eintrag wie ein Klick auf das Element', async () => {
    const mounted = await mountSearch({ items: [opened('file', 'docs/plan.md', 1)] })
    const showFile = vi.spyOn(useViewStore(), 'showFile').mockResolvedValue()
    await option(mounted, 'files:docs/plan.md').trigger('click')
    await flushPromises()
    expect(showFile).toHaveBeenCalledWith('docs/plan.md', undefined)
    mounted.wrapper.unmount()
  })

  it('eine über die Suche ausgeführte Aktion zählt als zuletzt verwendet', async () => {
    const mounted = await mountSearch()
    await option(mounted, 'actions:open-folder').trigger('click')
    await flushPromises()
    expect(mounted.api.recent.note).toHaveBeenCalledExactlyOnceWith({ kind: 'action', id: 'open-folder' })
    mounted.wrapper.unmount()
  })

  it('auf der Startseite die zuletzt geöffneten Ordner, mit Eingabe gefiltert; Öffnen wie auf der Startseite', async () => {
    const mounted = await mountSearch({ inEnvironment: false })
    expect(groupNames(mounted)).toEqual(['Schnellaktionen', 'Zuletzt verwendet'])
    expect(optionNames(mounted).slice(-2)).toEqual(['minimap', 'notizen'])
    await mounted.wrapper.get('input').setValue('noti')
    await flushPromises()
    expect(groupNames(mounted)).toEqual(['Ordner'])
    await option(mounted, 'folders:/projekte/notizen').trigger('click')
    await flushPromises()
    expect(mounted.api.environments.open).toHaveBeenCalledExactlyOnceWith('/projekte/notizen')
    expect(mounted.api.recent.note).not.toHaveBeenCalled()
    mounted.wrapper.unmount()
  })
})
