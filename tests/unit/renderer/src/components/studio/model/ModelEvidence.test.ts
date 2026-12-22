import { it, expect, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountWithApp } from '@tests/unit/mount'
import { createFakeApi } from '@tests/unit/fake-api'
import { studio } from '@src/shared/contract/studio'
import ModelEvidence from '@src/renderer/src/components/studio/model/ModelEvidence.vue'
import { modelEvidence as t } from '@src/shared/i18n/de/model-evidence'

it('liest nur bei Auftrag, vergleicht Fassungen und vergisst sie beim Wechsel', async () => {
  const api = createFakeApi()
  let revision = 'v1'
  const read = vi.fn(() => ({ sources: [{ kind: 'code' as const, path: 'src/a.ts', line: 9, revision }] }))
  api.answer(studio.evidence, read)
  const { wrapper } = mountWithApp(ModelEvidence, { api, props: { environment: '/a' } })
  expect(read).not.toHaveBeenCalled()
  const check = async () => {
    await wrapper.get('button').trigger('click')
    await flushPromises()
  }
  await check()
  expect(wrapper.text()).toContain('src/a.ts:9')
  expect(wrapper.text()).toContain(t.missing)
  await check()
  expect(wrapper.text()).toContain(t.same)
  revision = 'v2'
  await check()
  expect(wrapper.text()).toContain(t.changed)
  await wrapper.setProps({ environment: '/b' })
  expect(wrapper.find('dl').exists()).toBe(false)
  wrapper.unmount()
})
