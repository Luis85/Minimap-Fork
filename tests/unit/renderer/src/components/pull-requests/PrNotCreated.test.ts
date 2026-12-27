/**
 * Neben einer beschädigten Akte entsteht für denselben Branch kein zweiter Pull Request (E298, native-pull-requests/29):
 * Jede Stelle, die einen anlegt, nennt dann Datei und Grund statt des allgemeinen Fehlers.
 */
import { flushPromises } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { requestClient } from '@src/renderer/src/pull-requests/client'
import PersonalWorkContext from '@src/renderer/src/components/work-contexts/PersonalWorkContext.vue'
import WorkPackageResult from '@src/renderer/src/components/workflow/WorkPackageResult.vue'
import { useEnvironmentStore } from '@src/renderer/src/stores/environment'
import { usePersonalTargetStore } from '@src/renderer/src/stores/personal-target'
import { usePrDraftsStore } from '@src/renderer/src/stores/pr-drafts'
import PrComposer from '@src/renderer/src/components/pull-requests/PrComposer.vue'
import { useWorkPackagesStore } from '@src/renderer/src/stores/work-packages'
import { pullRequests } from '@src/shared/contract/pull-requests'
import type { Language } from '@src/shared/i18n'
import type { PrDamage } from '@src/shared/pull-requests'
import { createFakeApi } from '@tests/unit/fake-api'
import { mountWithApp } from '@tests/unit/mount'

const file = '.minimap/pull-requests/pr-alt.md'
const syntax: PrDamage = { kind: 'syntax', file, line: 4 }
const cases: [Language, PrDamage, string][] = [
  [
    'de',
    { ...syntax, folder: '/zwei' },
    `Nicht angelegt: Zu diesem Branch gehört schon ein beschädigter Datensatz, ${file} · /zwei (`
  ],
  ['de', { kind: 'newer-version', file }, `Nicht angelegt: Zu diesem Branch gehört schon ein Datensatz, ${file} (`],
  ['en', syntax, `Not created: this branch already has a damaged record, ${file} (`]
]

describe.each(cases)('ein nicht angelegter Pull Request auf %s', (language, damage, text) => {
  const apiWithRefusal = () => {
    const api = createFakeApi()
    api.answer(pullRequests.personal, () => ({ reason: 'damaged', damage }))
    return api
  }

  it('im Eingabefeld für einen neuen', async () => {
    const { wrapper } = mountWithApp(PrComposer, { api: apiWithRefusal(), language })
    const draft = usePrDraftsStore().get('new:')
    draft.error = 'create'
    draft.damage = damage
    await flushPromises()
    expect(wrapper.get('[role=alert]').text()).toContain(text)
    draft.damage = undefined
    await flushPromises()
    expect(wrapper.get('[role=alert]').text()).not.toContain(file)
  })

  it('bei einem Arbeitspaket', async () => {
    const props = { saved: false, title: 'Paket', target: '' }
    const { wrapper } = mountWithApp(WorkPackageResult, { api: apiWithRefusal(), language, props })
    const packages = useWorkPackagesStore()
    packages.draftFailed = true
    packages.draftDamage = damage
    await flushPromises()
    expect(wrapper.get('[role=alert]').text()).toContain(text)
  })

  it('im persönlichen Arbeitsstand', async () => {
    const { wrapper, api } = mountWithApp(PersonalWorkContext, { api: apiWithRefusal(), language })
    useEnvironmentStore().environment = { path: '/umgebung', name: 'umgebung' }
    await usePersonalTargetStore().refresh()
    await flushPromises()
    expect(requestClient(api).personal).toHaveBeenCalled()
    expect(wrapper.text()).toContain(text)
  })
})
