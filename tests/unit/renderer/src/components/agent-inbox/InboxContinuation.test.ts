import { expect, it } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import InboxContinuation from '@src/renderer/src/components/agent-inbox/InboxContinuation.vue'

it('beginnt ohne Fortsetzung und übernimmt die ausdrücklich gewählte Bedingung', async () => {
  const { wrapper } = mountWithApp(InboxContinuation)
  const select = wrapper.get('select')
  expect(select.element.value).toBe('none')
  await select.setValue('all')
  await select.setValue('first')
  expect(wrapper.emitted('update:modelValue')).toEqual([['all'], ['first']])
  wrapper.unmount()
})
