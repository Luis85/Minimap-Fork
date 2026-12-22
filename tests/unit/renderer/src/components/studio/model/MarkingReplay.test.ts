import { ideation } from '@src/shared/contract/ideation'
import { expect, it, vi } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import { createFakeApi } from '@tests/unit/fake-api'
import { markingReplay as t } from '@src/shared/i18n/de/marking-replay'
import { modelRules } from '@src/shared/i18n/de/model-rules'
import MarkingReplay from '@src/renderer/src/components/studio/model/MarkingReplay.vue'

it('liest nur bei Auftrag und prüft eingefügte Spuren ohne Agent und Projektschreibzugriff', async () => {
  const api = createFakeApi()
  const call = vi.fn(() => ({ reason: 'denied' as const }))
  api.answer(ideation.proposals, call)
  const { wrapper } = mountWithApp(MarkingReplay, { api, props: { inputs: [95, 64, true] as const, gap: 32 } })
  const [record, play, clear] = wrapper.findAll('button')
  const field = wrapper.get('textarea')
  expect(field.element.value).toBe('')
  await record!.trigger('click')
  const text = field.element.value
  expect(text).toContain('studio:assignTarget')
  await wrapper.setProps({ gap: 30 })
  await play!.trigger('click')
  expect(wrapper.get('[role=status]').text()).toContain(modelRules.ambiguous)
  await clear!.trigger('click')
  expect(field.element.value).toBe('')
  await field.setValue('{')
  await play!.trigger('click')
  expect(wrapper.get('[role=alert]').text()).toBe(t.invalid)
  await field.setValue(text)
  expect(wrapper.find('[role=alert]').exists()).toBe(false)
  await play!.trigger('click')
  expect(wrapper.get('[role=status]').text()).toContain(modelRules.ambiguous)
  expect(api.studio.model).not.toHaveBeenCalled()
  expect(call).not.toHaveBeenCalled()
  wrapper.unmount()
})
